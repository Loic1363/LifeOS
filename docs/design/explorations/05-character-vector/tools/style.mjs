// The three renderings. Layers are lists of items (see geom.mjs); a style
// turns an item into SVG. Geometry is shared, so the comparison is about
// rendering alone. Every paint is a CSS variable set on the root (palette.mjs).

export const STYLES = {
  A: { key: "A", name: "Ink", line: "An ink outline, light flat tones and one shade per material." },
  B: { key: "B", name: "Flat editorial", line: "No ink: flat colour blocks, each with a thin edge of its own darker tone." },
  C: { key: "C", name: "Soft cel", line: "Flat fills, one darker cel tone and a light rim per material, no outline." },
};

// "Everything but the shape": drawn clipped to the shape after a small shift,
// it leaves a crescent on one side. That is the flat shade (bottom right) and
// the light rim (top left). No gradient, no blur.
const BIG = "M-900-900h2700v2700h-2700z";
const SHADE = [3.4, 2.4], RIM = [2, 1.6];

export function renderItems(items, dir, ctx) {
  let out = "";
  const v = (name) => `var(--${name})`;
  for (const it of items) {
    if (!it) continue;
    if (it.t === "g") {
      const inner = renderItems(it.items, dir, it.scene === undefined ? ctx : { ...ctx, scene: it.scene });
      out += `<g${it.id ? ` data-layer="${it.id}"` : ""}${it.variant ? ` data-variant="${it.variant}"` : ""}${it.cls ? ` class="${it.cls}"` : ""}${it.tf ? ` transform="${it.tf}"` : ""}>${inner}</g>`;
      continue;
    }
    if (it.t === "raw") { out += it.svg; continue; }
    if (it.t === "l") {
      let stroke, w = it.w;
      if (it.paint) stroke = v(it.paint);
      else if (dir === "A") { stroke = it.soft ? v(it.m + "-l") : ctx.scene ? v("sline") : v("ink"); w *= it.soft ? 0.8 : 0.9; }
      else stroke = it.soft ? v(it.m + "-s") : v(it.m + "-l");
      out += `<path d="${it.d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="${it.cap ?? "round"}" stroke-linejoin="round"/>`;
      continue;
    }
    if (it.t === "a") {
      const paint = v("a-" + (it.v ?? it.area));
      if (it.stroke) {
        if (dir === "A" && !it.bare) out += `<path d="${it.d}" fill="none" stroke="${v("ink")}" stroke-width="${it.stroke + 1.3}" stroke-linecap="round" stroke-linejoin="round"/>`;
        out += `<path d="${it.d}" fill="none" stroke="${paint}" stroke-width="${it.stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
      } else {
        const edge = dir === "A" && !it.bare ? ` stroke="${v("ink")}" stroke-width="1.5" stroke-linejoin="round"` : "";
        out += `<path d="${it.d}" fill="${paint}"${edge}/>`;
      }
      continue;
    }
    // Closed shapes: "s" (a material) and "f" (an explicit paint).
    const isF = it.t === "f";
    const base = isF ? v(it.paint) : it.far ? v(it.m + "-s") : v(it.m);
    const m = it.m;
    const wantVol = !isF && it.vol !== false && !it.far && (it.vol !== undefined || !ctx.scene) && dir !== "B";
    const k = typeof it.vol === "number" ? it.vol : 1;
    const needClip = wantVol || (it.inner && it.inner.length);
    let stroke = "";
    if (it.edge !== false) {
      if (dir === "A") stroke = ` stroke="${ctx.scene ? v("sline") : v("ink")}" stroke-width="${it.sw ?? (ctx.scene ? 1.2 : 1.9)}" stroke-linejoin="round"`;
      else if (dir === "B" && !isF) stroke = ` stroke="${v(m + (it.far ? "-l" : "-s"))}" stroke-width="${ctx.scene ? 0.9 : 1.2}" stroke-linejoin="round"`;
      else if (dir === "C" && ctx.scene && !isF) stroke = ` stroke="${v(m + "-s")}" stroke-width="0.8" stroke-linejoin="round"`;
      else if (isF && it.line) stroke = ` stroke="${v(it.line)}" stroke-width="${it.sw ?? 1.2}" stroke-linejoin="round"`;
    }
    if (!needClip) { out += `<path d="${it.d}" fill="${base}"${stroke}/>`; continue; }
    const id = `${ctx.uid}c${ctx.c.n++}`;
    out += `<clipPath id="${id}"><path d="${it.d}"/></clipPath><path d="${it.d}" fill="${base}"/><g clip-path="url(#${id})">`;
    if (wantVol) {
      if (dir === "C") out += `<path d="${BIG}${it.d}" fill-rule="evenodd" fill="${v(m + "-h")}" transform="translate(${RIM[0] * k} ${RIM[1] * k})"/>`;
      out += `<path d="${BIG}${it.d}" fill-rule="evenodd" fill="${v(m + "-s")}" transform="translate(${-SHADE[0] * k} ${-SHADE[1] * k})"/>`;
    }
    for (const s of it.inner ?? []) {
      if (s.only && !s.only.includes(dir)) continue;
      out += `<path d="${s.d}" fill="${s.paint ? v(s.paint) : v((s.m ?? m) + (s.tone ? "-" + s.tone : ""))}"/>`;
    }
    out += "</g>";
    if (stroke) out += `<path d="${it.d}" fill="none"${stroke}/>`;
  }
  return out;
}

// Idle loop. Posture is an SVG transform attribute on an outer group, the
// animation is a CSS transform on the group inside it, so they never fight.
// --bt is the length of one breath, set by the activity trait.
export const ANIM_CSS = `
.lc .a-all,.lc .a-low,.lc .a-shift,.lc .a-up,.lc .a-head,.lc .a-eyes{transform-box:view-box}
.lc .a-all,.lc .a-low{transform-origin:182px 492px}
.lc .a-up{transform-origin:182px 306px}
.lc .a-head{transform-origin:184px 168px}
.lc .a-eyes{transform-origin:190px 123px}
.lc.act-0{--bt:5.6s}.lc.act-1{--bt:4s}.lc.act-2{--bt:2.8s}
@media (prefers-reduced-motion:no-preference){
.lc .a-up{animation:lc-breathe var(--bt) ease-in-out infinite}
.lc .a-head{animation:lc-head calc(var(--bt)*2) ease-in-out infinite}
.lc .a-eyes{animation:lc-blink 5.3s linear infinite}
.lc .a-shift{animation:lc-shift calc(var(--bt)*3) ease-in-out infinite}
.lc .a-low{animation:lc-lean calc(var(--bt)*3) ease-in-out infinite}
.lc.act-0 .a-up{animation-name:lc-sigh}
.lc.act-0 .a-head{animation:lc-sigh-head var(--bt) ease-in-out infinite}
.lc.act-0 .a-eyes{animation-duration:4.1s;animation-name:lc-blink-slow}
.lc.act-2 .a-all{animation:lc-bounce calc(var(--bt)/2) ease-in-out infinite}
}
@keyframes lc-breathe{0%,100%{transform:translateY(0) scaleY(1)}45%{transform:translateY(-1.5px) scaleY(1.006)}}
@keyframes lc-sigh{0%,100%{transform:translateY(0) scaleY(1)}38%,50%{transform:translateY(-2px) scaleY(1.008)}64%{transform:translateY(1.6px) scaleY(.992)}82%{transform:translateY(0) scaleY(1)}}
@keyframes lc-head{0%,100%{transform:rotate(0)}30%{transform:rotate(-.9deg)}70%{transform:rotate(.8deg)}}
@keyframes lc-sigh-head{0%,100%{transform:rotate(0)}40%,50%{transform:rotate(-1.4deg)}66%{transform:rotate(3deg) translateY(1.2px)}86%{transform:rotate(0)}}
@keyframes lc-blink{0%,95.5%,100%{transform:scaleY(1)}97.5%{transform:scaleY(.08)}}
@keyframes lc-blink-slow{0%,90%,100%{transform:scaleY(1)}94%,96%{transform:scaleY(.08)}}
@keyframes lc-shift{0%,100%{transform:translateX(0)}30%{transform:translateX(2.2px)}75%{transform:translateX(-1.4px)}}
@keyframes lc-lean{0%,100%{transform:skewX(0)}30%{transform:skewX(-.65deg)}75%{transform:skewX(.41deg)}}
@keyframes lc-bounce{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.011)}}
`;
