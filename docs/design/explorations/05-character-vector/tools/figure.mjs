// One picture: the scene of a stage, the character on it, and the palette of a level.
import { renderItems } from "./style.mjs";
import { buildCharacter, PRESETS, VIEW } from "./character.mjs";
import { buildScene } from "./scenes.mjs";
import { paletteCSS, stageOf } from "./palette.mjs";

let serial = 0;
// Keeps the items for which keep(item, layerPath) is true; groups survive if anything in them does.
export function prune(items, keep, path = []) {
  return items
    .map((it) => {
      if (it.t !== "g") return keep(it, path) ? it : null;
      const inner = prune(it.items, keep, it.id ? [...path, it.id] : path);
      return inner.length ? { ...it, items: inner } : null;
    })
    .filter(Boolean);
}
// Every layer that has a variant: [{ key: "torso/shirt-w1-g1", layer, variant, items, scene }].
export function listLayers(items, out = [], scene = false) {
  for (const it of items) {
    if (it.t !== "g") continue;
    const sc = it.scene ?? scene;
    if (it.id && it.variant) out.push({ key: `${it.id}/${it.variant}`, layer: it.id, variant: it.variant, items: it.items, scene: sc });
    else listLayers(it.items, out, sc);
  }
  return out;
}
// The asset contract, applied: a layer whose key is in `layers` is not drawn by
// the generator; the given SVG markup is used in its place. A key may be less
// specific than the variant: "torso/shirt-w1-g1", then "torso/shirt-w1", then "torso/shirt".
function replaceLayers(items, layers, uid, n = { v: 0 }) {
  return items.map((it) => {
    if (it.t !== "g") return it;
    if (it.id && it.variant) {
      const parts = it.variant.split("-");
      for (let k = parts.length; k > 0; k--) {
        const svg = layers[`${it.id}/${parts.slice(0, k).join("-")}`];
        if (svg === undefined) continue;
        const p = `${uid}r${n.v++}-`;
        return { ...it, items: [{ t: "raw", svg: svg.replace(/\bid="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`) }] };
      }
    }
    return { ...it, items: replaceLayers(it.items, layers, uid, n) };
  });
}
// dir: "A" | "B" | "C". level: 1..24; it sets the colour, and the stage unless one is given.
// cond: the six traits. scene: false for the man alone. crop: [x, y, w, h] in viewBox units.
// keep: an optional filter (item, layerPath) => boolean, to show layers apart.
// layers: optional hand-drawn replacements, { "layer/variant": "<svg markup>" }.
export function figureSVG({ dir = "C", level = 1, stage, cond = PRESETS.average, mood, scene = true, man = true, crop, width, height, cls = "", colourLevel, keep, layers }) {
  stage ??= stageOf(level);
  const ctx = { uid: "f" + (serial++).toString(36), c: { n: 0 }, scene: false };
  const vb = crop ?? [0, 0, ...VIEW];
  let items = [];
  if (scene) items.push(buildScene(stage));
  if (man) items.push(buildCharacter({ stage, cond, mood }));
  if (layers) items = replaceLayers(items, layers, ctx.uid);
  if (keep) items = prune(items, keep);
  const size = (width ? ` width="${width}"` : "") + (height ? ` height="${height}"` : "");
  const vars = paletteCSS({ dir, stage, level: colourLevel ?? level, running: cond.activity === 2 });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="lc act-${cond.activity}${cls ? " " + cls : ""}" data-dir="${dir}" viewBox="${vb.join(" ")}"${size} style="${vars}" role="img" aria-label="The character">${renderItems(items, dir, ctx)}</svg>`;
}
// One layer as a file of the asset contract: same viewBox, paints as CSS variables,
// with a default palette on the root so that it opens in colour in any editor.
export function layerSVG(entry, dir = "C", level = 13, stage = 3) {
  const ctx = { uid: "l", c: { n: 0 }, scene: entry.scene };
  const vars = paletteCSS({ dir, stage, level });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW[0]} ${VIEW[1]}" data-layer="${entry.layer}" data-variant="${entry.variant}" style="${vars}">${renderItems(entry.items, dir, ctx)}</svg>\n`;
}
