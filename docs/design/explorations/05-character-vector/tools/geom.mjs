// Path helpers. Plain Node.js, no dependency. Also runs in a browser.
// A point is [x, y] or [x, y, 1]; the third value marks a sharp corner.

export const num = (n) => String(Math.round(n * 10) / 10);

// A smooth path through the points (Catmull-Rom converted to cubic Béziers).
export function spline(pts, closed = true, k = 1) {
  const n = pts.length;
  const at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${num(pts[0][0])} ${num(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = p1[2] ? p1 : [p1[0] + ((p2[0] - p0[0]) * k) / 6, p1[1] + ((p2[1] - p0[1]) * k) / 6];
    const c2 = p2[2] ? p2 : [p2[0] - ((p3[0] - p1[0]) * k) / 6, p2[1] - ((p3[1] - p1[1]) * k) / 6];
    d += `C${num(c1[0])} ${num(c1[1])} ${num(c2[0])} ${num(c2[1])} ${num(p2[0])} ${num(p2[1])}`;
  }
  return d + (closed ? "Z" : "");
}

export const poly = (pts, closed = true) => "M" + pts.map((p) => `${num(p[0])} ${num(p[1])}`).join("L") + (closed ? "Z" : "");
export const mv = (pts, dx, dy) => pts.map((p) => [p[0] + dx, p[1] + dy, p[2]]);
export const flipX = (pts, cx) => pts.map((p) => [2 * cx - p[0], p[1], p[2]]).reverse();
export const scalePts = (pts, sx, sy = sx) => pts.map((p) => [p[0] * sx, p[1] * sy, p[2]]);

export function rect(x, y, w, h, r = 0) {
  if (!r) return `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`;
  r = Math.min(r, w / 2, h / 2);
  return `M${num(x + r)} ${num(y)}h${num(w - 2 * r)}a${num(r)} ${num(r)} 0 0 1 ${num(r)} ${num(r)}v${num(h - 2 * r)}a${num(r)} ${num(r)} 0 0 1 ${num(-r)} ${num(r)}h${num(2 * r - w)}a${num(r)} ${num(r)} 0 0 1 ${num(-r)} ${num(-r)}v${num(2 * r - h)}a${num(r)} ${num(r)} 0 0 1 ${num(r)} ${num(-r)}Z`;
}
export const ell = (cx, cy, rx, ry = rx) =>
  `M${num(cx - rx)} ${num(cy)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`;
export const seg = (x1, y1, x2, y2) => `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;

// Item constructors. An item is one drawable thing of a layer; the style
// (ink, flat, cel) decides later how it is stroked, filled and shaded.
const asPath = (p, closed, k) => (typeof p === "string" ? p : spline(p, closed, k));
// A closed shape in a material. Options: vol (false to skip automatic volume),
// far (pushed back: drawn in the shade tone), inner (shapes clipped to it), k (curve tension).
export const S = (p, m, o = {}) => ({ t: "s", d: asPath(p, true, o.k), m, ...o });
// A detail line in the line tone of a material. soft: a fold, drawn in the shade tone.
export const L = (p, m, w = 1.4, o = {}) => ({ t: "l", d: asPath(p, false, o.k), m, w, ...o });
// A shape or a line (stroke: width) in an area colour.
export const A = (p, area, o = {}) => ({ t: "a", d: asPath(p, !o.stroke, o.k), area, ...o });
// A shape with an explicit paint: a CSS variable name without the dashes.
export const F = (p, paint, o = {}) => ({ t: "f", d: asPath(p, true, o.k), paint, ...o });
// A named layer.
export const G = (id, items, o = {}) => ({ t: "g", id, items: items.flat(Infinity).filter(Boolean), ...o });
// A shape clipped to its parent: tone is "s" (shade), "h" (light) or "l" (line tone), or m names another material.
export const I = (p, tone = "s", o = {}) => ({ d: asPath(p, true, o.k), tone, ...o });
