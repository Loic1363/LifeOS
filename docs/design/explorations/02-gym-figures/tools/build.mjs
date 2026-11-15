// Design exploration 02 — Gym figures. Generator.
// Usage: node build.mjs <scratch-dir> [preferred-style]
// Writes figures/*.svg and preview.html next to this folder, and the pages used
// for the PNG sheets into <scratch-dir>. No dependency; reads Onest from node_modules.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..");
const repo = path.resolve(outDir, "../../../..");
const scratch = process.argv[2];
const preferred = process.argv[3] ?? "b";

// ---------- tokens (from apps/web/src/style/themes/light.ts) ----------
const TOK = {
  ink: "#141414",
  paper: "#ffffff",
  canvas: "#fcfbfc",
  hairline: "#eeeeee",
  muted: "#5c5c5c",
  secondary: "#4d4d4d",
  tone: "#dcdcdc", // illustration.tone
  toneSoft: "#ececec", // chart.progressTrack
  toneMid: "#b8b8b8", // chart.stackSoft
  toneDark: "#3a3a3a", // chart.lineStrong
  ground: "#d0d0d0",
  gym: "#6f9d0e", // candidate Gym accent
  gymEdge: "#4d6f06",
  gymTint: "#f6fbe9",
};

// ---------- math ----------
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const f = (n) => {
  const s = (Math.round(n * 100) / 100).toString();
  return s === "-0" ? "0" : s;
};
const up = (a) => [Math.sin(a * D2R), -Math.cos(a * D2R)];
const angDn = (vx, vy) => Math.atan2(-vx, vy) * R2D;
const angUp = (vx, vy) => Math.atan2(vx, -vy) * R2D;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const lerp = (a, b, p) => a + (b - a) * p;
const ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;

// Segment lengths of the rig, in units of a 240 box.
const L = { pel: 20, chest: 44, ua: 37, fa: 34, hand: 38, th: 46, sh: 46 };
const LEG = L.th + L.sh;
const BODY = LEG + L.pel + L.chest;
const FAR = 8; // horizontal offset of the far arm and leg
const ANKLE = 9; // ankle height above the sole
// Height of the ankle above the ground when the shoe is rotated by a degrees.
const FOOT_PTS = [[21.7, 8], [21.5, 5.5], [18.5, 9], [-6, 9], [-9, 5.5]];
const ankleH = (a) => Math.max(...FOOT_PTS.map(([x, y]) => x * Math.sin(a * D2R) + y * Math.cos(a * D2R)));

function ik(root, target, a, b, pick) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.01);
  const base = Math.atan2(dy, dx);
  const A = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const c = [1, -1].map((s) => [root[0] + a * Math.cos(base + s * A), root[1] + a * Math.sin(base + s * A)]);
  const j = pick(c[0], c[1]);
  const t = [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)];
  return { a1: angDn(j[0] - root[0], j[1] - root[1]), a2: angDn(t[0] - j[0], t[1] - j[1]) };
}
const shoulderOf = (hip, pelvis, chest) => add(add(hip, up(pelvis), L.pel), up(chest), L.chest);

// One repetition: go to the hard position, hold, come back, rest.
const rep = (a, b, c) => (t) => (t < a ? ease(t / a) : t < b ? 1 : t < c ? 1 - ease((t - b) / (c - b)) : 0);

// ---------- exercises ----------
// Each exercise gives pose(p): p = 0 is the start of the repetition, p = 1 its hardest point.
// frame = [x, y, w, h]: the part of the 240 box shown in the four-frame strips.
function pushLike({ gy, ax, handC, shoulderBottomY, foot }) {
  const A = [ax, gy - ankleH(foot)];
  const at = (b) => {
    const dir = [Math.cos(b * D2R), -Math.sin(b * D2R)];
    return { hip: add(A, dir, LEG), sh: add(A, dir, BODY) };
  };
  const bBot = Math.asin((A[1] - shoulderBottomY) / BODY) * R2D;
  let bTop = bBot;
  for (let b = 60; b > bBot; b -= 0.02) {
    const s = at(b).sh;
    if (Math.hypot(s[0] - handC[0], s[1] - handC[1]) <= L.ua + L.hand - 0.9) {
      bTop = b;
      break;
    }
  }
  return (p) => {
    const b = lerp(bTop, bBot, p);
    const { hip, sh } = at(b);
    const a = 90 - b;
    const arm = ik(sh, handC, L.ua, L.hand, (j1, j2) => (j1[0] < j2[0] ? j1 : j2));
    return { hip, pelvis: a, chest: a, head: a - 26 - 12 * p, thigh: a, shin: a, foot, sh, ua: arm.a1, fa: arm.a2, eye: 14 * p };
  };
}

const EX = {
  pushup: (() => {
    const gy = 184;
    const ax = 24;
    return {
      name: "Push-up",
      dur: 2.0,
      timing: rep(0.46, 0.52, 0.92),
      hard: 1,
      gy,
      ground: [10, 230],
      frame: [6, gy - 134, 228, 144],
      pose: pushLike({ gy, ax, handC: [ax + 151, gy - 6.6], shoulderBottomY: gy - 29, foot: 78 }),
    };
  })(),
  incline: (() => {
    const gy = 202;
    const ax = 30;
    const top = gy - 40;
    const hx = ax + 144;
    return {
      name: "Elevated push-up",
      dur: 2.0,
      timing: rep(0.46, 0.52, 0.92),
      hard: 1,
      gy,
      ground: [10, 230],
      frame: [6, gy - 172, 228, 182],
      support: { x1: hx - 17, x2: hx + 35, top },
      pose: pushLike({ gy, ax, handC: [hx, top - 6.6], shoulderBottomY: top - 29, foot: 68 }),
    };
  })(),
  squat: (() => {
    const gy = 226;
    const A = [100, gy - ANKLE];
    const H0 = add(A, [-1, -91.5]);
    const H1 = add(A, [-30, -47]);
    return {
      name: "Bodyweight squat",
      dur: 2.2,
      timing: rep(0.46, 0.52, 0.93),
      hard: 1,
      gy,
      ground: [52, 196],
      frame: [48, 4, 152, 232],
      pose: (p) => {
        const hip = [lerp(H0[0], H1[0], p), lerp(H0[1], H1[1], p)];
        const leg = ik(hip, A, L.th, L.sh, (j1, j2) => (j1[0] > j2[0] ? j1 : j2));
        const pelvis = lerp(2, 28, p);
        const chest = lerp(4, 40, p);
        return {
          hip, pelvis, chest, head: lerp(0, 9, p),
          thigh: leg.a1, shin: leg.a2, foot: 0,
          sh: shoulderOf(hip, pelvis, chest), ua: lerp(-4, -84, p), fa: lerp(-10, -93, p), eye: 14 * p,
        };
      },
    };
  })(),
  curl: (() => {
    const gy = 226;
    const A = [112, gy - ANKLE];
    const hip = add(A, [-1.5, -91.5]);
    const leg = ik(hip, A, L.th, L.sh, (j1, j2) => (j1[0] > j2[0] ? j1 : j2));
    return {
      name: "Dumbbell biceps curl",
      dur: 2.0,
      timing: rep(0.4, 0.48, 0.92),
      hard: 1,
      gy,
      ground: [48, 192],
      frame: [44, 4, 152, 232],
      dumbbell: true,
      pose: (p) => {
        const pelvis = lerp(0, -1, p);
        const chest = lerp(2, -2.5, p);
        return {
          hip, pelvis, chest, head: lerp(1, -1, p),
          thigh: leg.a1, shin: leg.a2, foot: 0,
          sh: shoulderOf(hip, pelvis, chest), ua: lerp(5, -7, p), fa: lerp(-7, -146, p),
          farArm: { ua: 6, fa: 0 }, eye: 14 * p,
        };
      },
    };
  })(),
  plank: (() => {
    const gy = 160;
    const A = [24, gy - ankleH(78)];
    const b0 = Math.asin((6.8 + L.ua - ankleH(78)) / BODY) * R2D;
    const dir = [Math.cos(b0 * D2R), -Math.sin(b0 * D2R)];
    const S = add(A, dir, BODY);
    return {
      name: "Plank",
      dur: 2.4,
      timing: (t) => (1 - Math.cos(2 * Math.PI * t)) / 2,
      hard: 0,
      hold: true,
      gy,
      ground: [10, 230],
      frame: [6, gy - 90, 228, 100],
      pose: (p) => {
        const hip = add(add(A, dir, LEG), [dir[1], -dir[0]], 1.8 * p);
        const legA = angDn(A[0] - hip[0], A[1] - hip[1]);
        const torA = angUp(S[0] - hip[0], S[1] - hip[1]);
        return {
          hip, pelvis: torA, chest: torA, head: torA - 16 + 2 * p,
          thigh: legA, shin: legA, foot: 78,
          sh: S, ua: 0, fa: -90, breath: 1 + 0.045 * p, eye: 10,
        };
      },
    };
  })(),
  crunch: (() => {
    const gy = 166;
    const H = [136, gy - 15];
    const A = [H[0] + 58, gy - ANKLE];
    const leg = ik(H, A, L.th, L.sh, (j1, j2) => (j1[1] < j2[1] ? j1 : j2));
    return {
      name: "Crunch",
      dur: 1.8,
      timing: rep(0.42, 0.5, 0.92),
      hard: 1,
      gy,
      ground: [10, 230],
      frame: [6, gy - 98, 228, 108],
      pose: (p) => {
        const pelvis = lerp(-90, -86, p);
        const chest = lerp(-88, -52, p);
        return {
          hip: H, pelvis, chest, head: chest + lerp(2, 15, p),
          thigh: leg.a1, shin: leg.a2, foot: 0,
          sh: shoulderOf(H, pelvis, chest), ua: chest - 20, fa: chest - 166, eye: 14 * p,
        };
      },
    };
  })(),
};
const ORDER = ["pushup", "incline", "squat", "curl", "plank", "crunch"];

// ---------- shapes (local coordinates, joint at 0,0, segment along +y) ----------
const capsule = (r1, r2, len) =>
  `M${-r1},0A${r1},${r1} 0 0 1 ${r1},0L${r2},${len}A${r2},${r2} 0 0 1 ${-r2},${len}Z`;
const SH = {
  upperArm: capsule(8, 6.8, L.ua),
  forearm: capsule(6.8, 5.6, L.fa),
  thigh: capsule(12.5, 9.5, L.th),
  thighShorts: "M-12.5,0A12.5,12.5 0 0 1 12.5,0L11.26,19L-11.26,19Z",
  shin: capsule(9, 6.6, L.sh),
  foot: "M-8,-3L6,-3.5C11.5,-1 19,1 21.5,5.5C22.5,9 20.5,9 18.5,9L-6,9Q-9,9 -9,5.5Z",
  pelvis: "M15,0A15,15 0 0 1 -15,0L-14.5,-19Q-14.5,-24.5 0,-24.5Q14.5,-24.5 14.5,-19Z",
  chest:
    "M-14.5,4C-15,-13 -17.5,-27 -16.5,-40C-16,-51 -8.5,-56 1,-56C10.5,-56 18,-51 18.5,-40C19,-29 16.5,-19 17,-8C17.2,-2 15.5,4 14.5,4Q0,9 -14.5,4Z",
  head: "M-5,-39L13,-39A12,12 0 0 1 25,-27L25,-13A12,12 0 0 1 13,-1L-5,-1A12,12 0 0 1 -17,-13L-17,-27A12,12 0 0 1 -5,-39Z",
  band: "M-16.12,-31.5L24.12,-31.5A12,12 0 0 1 25,-27L25,-24.5L-17,-24.5L-17,-27A12,12 0 0 1 -16.12,-31.5Z",
};
const HEAD_AT = [1.5, -54]; // neck pivot in chest coordinates

let uidSeq = 0;

function figure(exKey, style, opt = {}) {
  const ex = EX[exKey];
  const { p = ex.hard, anim = false, css = false, size = 240, vb = "0 0 240 240", w, h, small = false, cls = "", title = true } = opt;
  const P = ex.pose(p);
  const hid = `gfh${++uidSeq}`;
  const T = (v) => `translate(${f(v[0])} ${f(v[1])})`;
  const R = (a) => `rotate(${f(a)})`;

  const part = (role, d, far = false) => {
    if (style === "b") {
      if (far) return `<path class="o ${role === "shoe" ? "k-shoe" : "k-far"}" d="${d}"/>`;
      if (role === "shorts") return `<path class="oh" fill="url(#${hid})" d="${d}"/>`;
      return `<path class="o k-${role}" d="${d}"/>`;
    }
    return `<path class="o" d="${d}"/>`;
  };
  const handC = (far) =>
    style === "b" ? `<circle class="o ${far ? "k-far" : "k-skin"}" cy="${L.hand}" r="6.6"/>` : `<circle class="o" cy="${L.hand}" r="6.6"/>`;
  const dumbbell =
    `<rect class="k-prop" x="-14" y="${L.hand - 1.7}" width="28" height="3.4"/>` +
    `<rect class="k-prop" x="-18.5" y="${L.hand - 9}" width="9" height="18" rx="2.4"/>` +
    `<rect class="k-prop" x="9.5" y="${L.hand - 9}" width="9" height="18" rx="2.4"/>`;

  const arm = (far) => {
    const o = far && P.farArm ? P.farArm : P;
    const sfx = far && P.farArm ? "F" : "";
    return (
      `<g class="j-sh" transform="${T(P.sh)}"><g class="j-ua${sfx}" transform="${R(o.ua)}">` +
      part("skin", SH.upperArm, far) +
      `<g transform="translate(0 ${L.ua})"><g class="j-fa${sfx}" transform="${R(o.fa - o.ua)}">` +
      (ex.dumbbell && !far ? dumbbell : "") + part("skin", SH.forearm, far) + handC(far) +
      `</g></g></g></g>`
    );
  };
  const leg = (far) =>
    `<g class="j-hip" transform="${T(P.hip)}"><g class="j-th" transform="${R(P.thigh)}">` +
    `<g transform="translate(0 ${L.th})"><g class="j-kn" transform="${R(P.shin - P.thigh)}">` +
    part("skin", SH.shin, far) +
    `<g transform="translate(0 ${L.sh})"><g class="j-ft" transform="${R(P.foot - P.shin)}">` +
    part("shoe", SH.foot, far) +
    `</g></g></g></g>` +
    part("skin", SH.thigh, far) +
    (style === "b" && !far ? part("shorts", SH.thighShorts) : "") +
    `</g></g>`;
  const torso =
    `<g class="j-hip" transform="${T(P.hip)}"><g class="j-pel" transform="${R(P.pelvis)}">` +
    `<g transform="translate(0 ${-L.pel})"><g class="j-ch" transform="${R(P.chest - P.pelvis)}">` +
    `<g class="j-br"${P.breath ? ` transform="scale(${f(P.breath)} 1)"` : ""}>` + part("shirt", SH.chest) + `</g>` +
    `<g transform="translate(${HEAD_AT[0]} ${HEAD_AT[1]})"><g class="j-hd" transform="${R(P.head - P.chest)}">` +
    part("head", SH.head) + `<path class="band" d="${SH.band}"/>` +
    `<g transform="translate(17.5 -16)"><path class="eye j-ey" d="M-2.8,0L2.8,0" transform="${R(P.eye ?? 0)}"/></g>` +
    `</g></g></g></g>` +
    part("shorts", SH.pelvis) +
    `</g></g>`;

  let props = `<path class="gnd" d="M${ex.ground[0]},${ex.gy}L${ex.ground[1]},${ex.gy}"/>`;
  if (ex.support) {
    const s = ex.support;
    const legH = ex.gy - s.top - 7;
    props +=
      `<rect class="o k-sup2" x="${s.x1 + 6}" y="${s.top + 7}" width="6" height="${legH}"/>` +
      `<rect class="o k-sup2" x="${s.x2 - 12}" y="${s.top + 7}" width="6" height="${legH}"/>` +
      `<rect class="o k-sup2" x="${s.x1 + 12}" y="${f(s.top + 7 + legH * 0.5)}" width="${s.x2 - s.x1 - 24}" height="4"/>` +
      `<rect class="o k-sup" x="${s.x1}" y="${s.top}" width="${s.x2 - s.x1}" height="7" rx="1.5"/>`;
  }
  const defs =
    style === "b"
      ? `<defs><pattern id="${hid}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="hb" width="4" height="4"/><path class="hl" d="M2,0L2,4"/></pattern></defs>`
      : "";
  const body =
    props +
    `<g class="far" transform="translate(${FAR} 0)">${arm(true)}</g>` +
    `<g class="far" transform="translate(${FAR} 0)">${leg(true)}</g>` +
    torso + leg(false) + arm(false);

  const style_ = css ? `<style>${lookCss(style)}${anim ? animCss(exKey) : ""}</style>` : "";
  const classes = `gf gf-${style}${anim ? ` gf-${exKey}` : ""}${small ? " gf-s" : ""}${cls ? ` ${cls}` : ""}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="${classes}" viewBox="${vb}" width="${w ?? size}" height="${h ?? size}" role="img" aria-label="${ex.name}">` +
    (title ? `<title>${ex.name}</title>` : "") + style_ + defs + body + `</svg>`
  );
}

// ---------- CSS ----------
const BASE_CSS =
  `.gf{--gf-ink:${TOK.ink};--gf-paper:${TOK.paper};--gf-accent:${TOK.gym};--gf-ground:${TOK.ground};overflow:visible}` +
  `.gf [class^="j-"]{transform-origin:0 0}.gf .j-br{transform-origin:-16px 0}.gf-s .far{display:none}`;
const LOOK = {
  a:
    `.gf-a{--gf-sw:2.5px}.gf-a.gf-s{--gf-sw:5px}` +
    `.gf-a .o,.gf-a .band{fill:var(--gf-paper);stroke:var(--gf-ink);stroke-width:var(--gf-sw);stroke-linejoin:round;stroke-linecap:round}` +
    `.gf-a .band{fill:var(--gf-accent)}` +
    `.gf-a .eye{fill:none;stroke:var(--gf-ink);stroke-width:var(--gf-sw);stroke-linecap:round}` +
    `.gf-a .k-prop{fill:var(--gf-ink)}` +
    `.gf-a .gnd{fill:none;stroke:var(--gf-ground);stroke-width:calc(var(--gf-sw)*.6);stroke-linecap:round}`,
  b:
    `.gf-b{--gf-sw:1.7px;--gf-line:${TOK.ink};--gf-tone:${TOK.tone};--gf-shade:${TOK.toneMid};--gf-dark:${TOK.toneDark};--gf-hatch:1.15px}` +
    `.gf-b.gf-s{--gf-sw:3.6px}.gf-b.gf-s .oh{fill:var(--gf-shade)}` +
    `.gf-b .o,.gf-b .oh,.gf-b .band{stroke:var(--gf-line);stroke-width:var(--gf-sw);stroke-linejoin:round;stroke-linecap:round}` +
    `.gf-b .o{fill:var(--gf-paper)}.gf-b .k-shirt{fill:var(--gf-tone)}.gf-b .k-far{fill:var(--gf-shade)}` +
    `.gf-b .k-shoe,.gf-b .k-prop{fill:var(--gf-dark)}.gf-b .k-sup{fill:var(--gf-tone)}.gf-b .k-sup2{fill:var(--gf-shade)}` +
    `.gf-b .band{fill:var(--gf-accent)}` +
    `.gf-b .eye{fill:none;stroke:var(--gf-line);stroke-width:calc(var(--gf-sw)*1.3);stroke-linecap:round}` +
    `.gf-b .hb{fill:var(--gf-paper)}.gf-b .hl{stroke:var(--gf-line);stroke-width:var(--gf-hatch)}` +
    `.gf-b .gnd{fill:none;stroke:var(--gf-ground);stroke-width:var(--gf-sw);stroke-linecap:round}`,
  c:
    `.gf-c{--gf-sw:2.4px}` +
    `.gf-c .o,.gf-c .k-prop{fill:var(--gf-ink);stroke:var(--gf-paper);stroke-width:var(--gf-sw);stroke-linejoin:round}` +
    `.gf-c .k-sup,.gf-c .k-sup2{stroke:none}.gf-c .band{fill:var(--gf-accent)}` +
    `.gf-c .eye{fill:none;stroke:var(--gf-paper);stroke-width:var(--gf-sw);stroke-linecap:round}` +
    `.gf-c .gnd{fill:none;stroke:var(--gf-ink);stroke-width:calc(var(--gf-sw)*.6);stroke-linecap:round}`,
};
const lookCss = (style) => BASE_CSS + LOOK[style];

const N = 20;
function animCss(exKey) {
  const ex = EX[exKey];
  const poses = [];
  for (let k = 0; k <= N; k++) poses.push(ex.pose(ex.timing(k / N)));
  const tr = (v) => `translate(${f(v[0])}px,${f(v[1])}px)`;
  const ro = (a) => `rotate(${f(a)}deg)`;
  const tracks = {
    hip: (P) => tr(P.hip),
    pel: (P) => ro(P.pelvis),
    ch: (P) => ro(P.chest - P.pelvis),
    hd: (P) => ro(P.head - P.chest),
    th: (P) => ro(P.thigh),
    kn: (P) => ro(P.shin - P.thigh),
    ft: (P) => ro(P.foot - P.shin),
    sh: (P) => tr(P.sh),
    ua: (P) => ro(P.ua),
    fa: (P) => ro(P.fa - P.ua),
    br: (P) => (P.breath ? `scale(${f(P.breath)},1)` : ""),
    ey: (P) => ro(P.eye ?? 0),
    uaF: (P) => (P.farArm ? ro(P.farArm.ua) : ""),
  };
  let rules = "";
  let frames = "";
  for (const [name, get] of Object.entries(tracks)) {
    const vals = poses.map(get);
    if (vals.every((v) => v === vals[0])) continue;
    rules += `.gf-${exKey} .j-${name}{animation:gf-${exKey}-${name} ${ex.dur}s linear infinite}`;
    let kf = "";
    for (let k = 0; k <= N; k++) {
      // drop a keyframe that repeats both neighbours (holds)
      if (k > 0 && k < N && vals[k] === vals[k - 1] && vals[k] === vals[k + 1]) continue;
      kf += `${f((k / N) * 100)}%{transform:${vals[k]}}`;
    }
    frames += `@keyframes gf-${exKey}-${name}{${kf}}`;
  }
  return `@media (prefers-reduced-motion:no-preference){${rules}}${frames}`;
}

// ---------- pages ----------
const font = (w) =>
  fs.readFileSync(path.join(repo, `node_modules/@fontsource/onest/files/onest-latin-${w}-normal.woff2`)).toString("base64");
const FONT_CSS = [400, 500, 600]
  .map((w) => `@font-face{font-family:Onest;font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`)
  .join("");
const PAGE_CSS =
  FONT_CSS +
  `*{box-sizing:border-box}html,body{margin:0}body{font-family:Onest,system-ui,sans-serif;color:${TOK.ink};background:${TOK.paper};font-size:14px;line-height:1.4;-webkit-font-smoothing:antialiased}` +
  `h1,h2,h3,p{margin:0}.muted{color:${TOK.muted}}.sq{display:inline-block;width:10px;height:10px;border-radius:3px;background:${TOK.gym};margin-right:10px}`;
const ALL_LOOK = BASE_CSS + LOOK.a + LOOK.b + LOOK.c;
const html = (title, css, body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${PAGE_CSS}${ALL_LOOK}${css}</style></head><body>${body}</body></html>`;

const STYLE = {
  a: { name: "A — Line", line: "Ink outline at one constant weight. Nothing is filled except the dumbbell; the headband is the only colour." },
  b: { name: "B — Print", line: "Paper skin, flat greys for clothes and the far side, one hatch for the shorts, a thin ink outline." },
  c: { name: "C — Silhouette", line: "Near-black solids. Each part keeps a white keyline, so joints and overlaps read as negative space." },
};

function sheet(style) {
  const cell = (k) => {
    const ex = EX[k];
    const [x, y, w, h] = ex.frame;
    const frames = [0, 0.25, 0.5, 0.75]
      .map((t) => figure(k, style, { p: ex.timing(t), vb: `${x} ${y} ${w} ${h}`, w, h, title: false }))
      .join("");
    const times = [0, 0.25, 0.5, 0.75].map((t) => `<span style="width:${w}px">${(t * ex.dur).toFixed(1)} s</span>`).join("");
    return `<section><div class="strip">${frames}</div><div class="times">${times}</div><h2>${ex.name}</h2><p class="muted">${ex.hold ? `Held · ${ex.dur} s breathing loop` : `One repetition · ${ex.dur} s loop`}</p></section>`;
  };
  const css =
    `body{width:1600px;height:1000px;padding:26px 32px 0;overflow:hidden}` +
    `header{display:flex;align-items:baseline;gap:18px;height:56px}h1{font-size:22px;font-weight:600}header p{font-size:14px;color:${TOK.muted}}header .r{margin-left:auto;font-size:13px;color:${TOK.muted}}` +
    `main{display:grid;grid-template-columns:912px 624px;height:896px}` +
    `.col{display:flex;flex-direction:column;justify-content:space-between}.col.r{justify-content:space-around;border-left:1px solid ${TOK.hairline};padding-left:16px}` +
    `.strip{display:flex}.strip svg{flex:none}` +
    `.times{display:flex;font-size:12px;color:${TOK.muted};margin-top:4px}.times span{text-align:center}` +
    `h2{font-size:16px;font-weight:600;margin-top:4px;display:inline-block}section p{display:inline-block;margin-left:10px;font-size:13px}`;
  return html(
    `Style ${STYLE[style].name}`,
    css,
    `<header><h1>Style ${STYLE[style].name}</h1><p>${STYLE[style].line}</p><span class="r">LifeOS · Gym figures · four frames of each loop, drawn at the 240 px size</span></header>` +
      `<main><div class="col">${["pushup", "incline", "plank", "crunch"].map(cell).join("")}</div><div class="col r">${["squat", "curl"].map(cell).join("")}</div></main>`,
  );
}

function detail(style) {
  const k = "curl";
  const notes = {
    a: ["Stroke 2.5 units of a 240 box, round joins, one weight everywhere", "Parts are filled with the page colour only, so near limbs hide far ones", "Dumbbell: solid ink. Headband: Gym accent", "At 64 px the stroke doubles to stay above 1 px and the far arm and leg are dropped"],
    b: ["Outline 1.7 units, ink", "Skin: paper. Shirt: illustration tone #dcdcdc", "Far arm and leg: #b8b8b8. Shoes and dumbbell: #3a3a3a", "Shorts: 45° hatch, 4 unit pitch. Headband: Gym accent", "At 64 px: outline 3.6 units, shorts in flat grey, far arm and leg dropped"],
    c: ["Every part: ink #141414, no outline", "A 2.4 unit keyline in the page colour separates overlapping parts", "Eye: page colour. Headband: Gym accent", "At 64 px only the far arm and leg are dropped; the keyline stays"],
  }[style];
  const sizes = [240, 120, 64]
    .map((s) => `<div class="sz">${figure(k, style, { size: s, small: s <= 64, title: false })}<span>${s} px</span></div>`)
    .join("");
  const css =
    `body{width:1200px;height:680px;padding:44px 48px;overflow:hidden;display:grid;grid-template-columns:520px 1fr;column-gap:56px}` +
    `.big{width:520px;height:560px;display:flex;align-items:center;justify-content:center;border-right:1px solid ${TOK.hairline}}` +
    `h1{font-size:22px;font-weight:600}.sub{font-size:14px;color:${TOK.muted};margin-top:4px}` +
    `.row{display:flex;align-items:flex-end;gap:40px;margin-top:28px;height:270px}.sz{display:flex;flex-direction:column;align-items:center;gap:8px}.sz span{font-size:12px;color:${TOK.muted}}` +
    `ul{margin:26px 0 0;padding:0;list-style:none;border-top:1px solid ${TOK.hairline}}li{padding:9px 0;border-bottom:1px solid ${TOK.hairline};font-size:14px;color:${TOK.secondary}}`;
  return html(
    `Style ${STYLE[style].name} detail`,
    css,
    `<div class="big">${figure(k, style, { size: 480, title: false })}</div><div><h1>Style ${STYLE[style].name}</h1><p class="sub">Dumbbell biceps curl, top of the repetition · 480 px, and the same drawing at 240, 120 and 64 px</p><div class="row">${sizes}</div><ul>${notes.map((n) => `<li>${n}</li>`).join("")}</ul></div>`,
  );
}

function context(style) {
  const rows = [
    ["pushup", "Push-up", "3 × 10", "Done"],
    ["incline", "Elevated push-up", "3 × 12", "Set 2 of 3"],
    ["squat", "Bodyweight squat", "3 × 15", "Next"],
    ["curl", "Dumbbell biceps curl", "3 × 12 · 8 kg", ""],
    ["plank", "Plank", "3 × 40 s", ""],
    ["crunch", "Crunch", "3 × 20", ""],
  ];
  const list = rows
    .map(
      ([k, name, dose, state], i) =>
        `<li class="${i === 1 ? "now" : ""}">${figure(k, style, { size: 64, small: true, title: false })}<span class="nm">${name} · ${dose}</span><span class="st ${state === "Done" ? "done" : ""}">${state}</span></li>`,
    )
    .join("");
  const areas = [
    ["Body", "#ef6818"], ["Sleep", "#664af8"], ["Activity", "#139c7e"], ["Heart", "#bf59c6"],
    ["Drinks", "#136cb2"], ["Social", "#f20575"], ["Learning", "#b98600"], ["Gym", TOK.gym],
  ];
  const side =
    `<aside><div class="logo"><b></b>LifeOS</div><div class="nav">Today</div><div class="grp">Areas</div>` +
    areas.map(([n, c]) => `<div class="nav${n === "Gym" ? " on" : ""}"><i style="background:${c}"></i>${n}</div>`).join("") +
    `</aside>`;
  const css =
    `body{width:1600px;height:1000px;overflow:hidden;background:${TOK.canvas};display:grid;grid-template-columns:232px 1fr}` +
    `aside{background:#f7f7f7;border-right:1px solid ${TOK.hairline};padding:18px 8px}` +
    `.logo{font-weight:600;font-size:15px;padding:2px 10px 22px;display:flex;align-items:center;gap:8px}.logo b{width:18px;height:18px;border-radius:5px;background:${TOK.ink}}` +
    `.grp{font-size:12px;font-weight:500;color:${TOK.muted};padding:20px 10px 8px}` +
    `.nav{height:33px;display:flex;align-items:center;padding:0 12px;font-size:13.5px;color:${TOK.secondary};border-radius:8px}.nav i{width:10px;height:10px;border-radius:3px;margin-right:12px}` +
    `.nav.on{background:#fff;border:1px solid ${TOK.hairline};color:${TOK.ink};font-weight:500}` +
    `main{padding:40px 48px}` +
    `.head{display:flex;align-items:center;margin-bottom:28px}.head h1{font-size:20px;font-weight:600}.head p{margin-left:14px;color:${TOK.muted}}` +
    `.btn{margin-left:auto;background:${TOK.ink};color:#fff;font-weight:500;font-size:14px;border-radius:8px;padding:9px 16px}` +
    `.sheet{background:#fff;border:1px solid ${TOK.hairline};border-radius:14px;display:grid;grid-template-columns:1fr 440px}` +
    `.list{padding:40px 48px}.list h2,.card h2{font-size:16px;font-weight:600}.list h2 span{font-weight:400;color:${TOK.muted};margin-left:10px;font-size:14px}` +
    `ol{list-style:none;margin:18px 0 0;padding:0}li{display:flex;align-items:center;height:88px;border-top:1px solid ${TOK.hairline};gap:20px}` +
    `li .nm{font-size:14px;font-weight:500}li .st{margin-left:auto;font-size:13px;color:${TOK.muted}}li.now .st{color:${TOK.ink};font-weight:500}` +
    `.week{margin-top:40px}.week h2{font-size:16px;font-weight:600}.week h2 span{font-weight:400;color:${TOK.muted};margin-left:10px;font-size:14px}.goals{display:grid;grid-template-columns:repeat(3,1fr);gap:52px;margin-top:20px}.goal div{display:flex;justify-content:space-between;font-size:14px;font-weight:500}.goal div span{font-weight:400;color:${TOK.muted}}.goal div span b{color:${TOK.ink};font-weight:500}.goal i{display:block;height:4px;border-radius:2px;background:#ececec;margin-top:12px}.goal i b{display:block;height:4px;border-radius:2px;background:${TOK.ink}}.goal p{font-size:13px;color:${TOK.muted};margin-top:12px}` +
    `.card{border-left:1px solid ${TOK.hairline};padding:40px 48px;display:flex;flex-direction:column}` +
    `.card .lbl{font-size:14px;color:${TOK.muted};display:flex;align-items:center}` +
    `.card .fig{height:264px;display:flex;align-items:center;justify-content:center;margin:8px 0 4px}` +
    `.card .n{font-size:48px;font-weight:600;line-height:1;margin-top:18px}.card .n small{font-size:16px;font-weight:400;color:${TOK.muted};margin-left:8px}` +
    `.bars{display:flex;gap:6px;margin-top:22px}.bars i{flex:1;height:4px;border-radius:2px;background:#ececec}.bars i.f{background:${TOK.ink}}` +
    `.meta{display:flex;justify-content:space-between;margin-top:12px;font-size:13px;color:${TOK.muted}}.meta b{color:${TOK.ink};font-weight:500}` +
    `.next{margin-top:auto;padding-top:20px;border-top:1px solid ${TOK.hairline};font-size:13px;color:${TOK.muted};display:flex;justify-content:space-between}.next b{color:${TOK.ink};font-weight:500}`;
  const body =
    side +
    `<main><div class="head"><h1>Gym</h1><p>Sunday 15 November</p><span class="btn">+ Log set</span></div>` +
    `<div class="sheet"><div class="list"><h2>Morning routine<span>6 exercises · about 14 min</span></h2><ol>${list}</ol></div>` +
    `<div class="card"><div class="lbl"><i class="sq"></i>Now doing</div><div class="fig">${figure("incline", style, { size: 240, p: 0.55, title: false })}</div>` +
    `<h2>Elevated push-up</h2><div class="n">12<small>reps</small></div><div class="bars"><i class="f"></i><i class="f"></i><i></i></div>` +
    `<div class="meta"><span><b>Set 2</b> of 3</span><span>Rest 45 s after this set</span></div>` +
    `<div class="next"><span>Next</span><b>Bodyweight squat · 3 × 15</b></div></div></div>` +
    `<section class="week"><h2>This week<span>Mon–Sun</span></h2><div class="goals">` +
    [["Routines", "<b>3</b> of 4", 75, "1 to go"], ["Push-ups", "<b>96</b> of 120", 80, "24 to go"], ["Plank", "<b>6 min</b> of 8", 75, "2 min to go"]].map(([n, v, pc, note]) => `<div class="goal"><div>${n}<span>${v}</span></div><i><b style="width:${pc}%"></b></i><p>${note}</p></div>`).join("") +
    `</div></section></main>`;
  return html("Gym figures in context", css, body);
}

function preview() {
  const anim = ORDER.map(animCss).join("");
  const rows = ORDER.map((k) => {
    const ex = EX[k];
    const cells = ["a", "b", "c"]
      .map(
        (s) =>
          `<div class="cell">${figure(k, s, { anim: true })}${figure(k, s, { anim: true, size: 64, small: true, title: false })}</div>`,
      )
      .join("");
    return `<div class="name"><h2>${ex.name}</h2><p>${ex.hold ? "held, breathing" : "one repetition"} · ${ex.dur} s</p></div>${cells}`;
  }).join("");
  const css =
    anim +
    `body{background:${TOK.canvas};padding:40px 48px 64px}` +
    `.wrap{max-width:1320px;margin:0 auto}h1{font-size:22px;font-weight:600}.lead{color:${TOK.muted};margin-top:6px;max-width:760px}` +
    `.grid{display:grid;grid-template-columns:190px repeat(3,1fr);background:#fff;border:1px solid ${TOK.hairline};border-radius:14px;margin-top:28px;padding:8px 40px 24px}` +
    `.grid>*{border-bottom:1px solid ${TOK.hairline};padding:20px 0}.grid>*:nth-last-child(-n+4){border-bottom:0}` +
    `.th h3{font-size:16px;font-weight:600}.th p{font-size:13px;color:${TOK.muted};margin-top:4px;max-width:300px}` +
    `.name{display:flex;flex-direction:column;justify-content:center}.name h2{font-size:14px;font-weight:500}.name p{font-size:13px;color:${TOK.muted};margin-top:2px}` +
    `.cell{display:flex;align-items:flex-end;gap:20px}` +
    `.foot{font-size:13px;color:${TOK.muted};margin-top:18px}`;
  const head =
    `<div class="th"></div>` + ["a", "b", "c"].map((s) => `<div class="th"><h3>${STYLE[s].name}</h3><p>${STYLE[s].line}</p></div>`).join("");
  return html(
    "LifeOS · Gym figures · motion preview",
    css,
    `<div class="wrap"><h1>Gym figures · motion preview</h1><p class="lead">Design exploration 02. The same six exercises in three styles, each at 240 px and at 64 px. Inline SVG animated with CSS keyframes only. With “reduce motion” switched on in the system, every figure rests on its hardest position.</p><div class="grid">${head}${rows}</div><p class="foot">Nothing on this page is loaded from the network.</p></div>`,
  );
}

// ---------- write ----------
fs.mkdirSync(path.join(outDir, "figures"), { recursive: true });
for (const s of ["a", "b", "c"])
  for (const k of ORDER) fs.writeFileSync(path.join(outDir, "figures", `${s}-${k}.svg`), figure(k, s, { anim: true, css: true }) + "\n");
fs.writeFileSync(path.join(outDir, "preview.html"), preview() + "\n");
if (scratch) {
  fs.mkdirSync(scratch, { recursive: true });
  for (const s of ["a", "b", "c"]) {
    fs.writeFileSync(path.join(scratch, `style-${s}.html`), sheet(s));
    fs.writeFileSync(path.join(scratch, `style-${s}-detail.html`), detail(s));
    fs.writeFileSync(path.join(scratch, `in-context-${s}.html`), context(s));
  }
  fs.writeFileSync(path.join(scratch, `in-context.html`), context(preferred));
}
console.log("built", ORDER.length * 3, "figures; preview.html", fs.statSync(path.join(outDir, "preview.html")).size, "bytes");
