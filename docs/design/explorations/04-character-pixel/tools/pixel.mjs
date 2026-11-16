// Pixel grid, masks and a PNG writer. Plain Node.js, no dependency.
// A grid stores colour names (see COLORS); null is transparent. Each pixel also
// remembers the layer that drew it, so a sprite can be shown layer by layer.
import zlib from "node:zlib";

// Greys and area colours are the LifeOS light theme tokens
// (apps/web/src/style/themes/light.ts), copied here so the tools stay standalone.
export const COLORS = {
  paper: "#ffffff",
  ink: "#141414",
  dark: "#3a3a3a",
  shade: "#b8b8b8",
  tone: "#dcdcdc",
  mist: "#eeeeee",
  ground: "#d0d0d0",
  body: "#ef6818",
  sleep: "#664af8",
  activity: "#139c7e",
  social: "#f20575",
  learning: "#b98600",
  gym: "#6e9d0e",
  drinks: "#136cb2",
  heart: "#bf59c6",
  neutral: "#8a8a8a",
  sleepLine: "#d9d2fd",
  bodyTint: "#fdf6ed",
  sleepTint: "#f3f1ff",
  activityTint: "#f1fdf9",
  socialTint: "#fdf0f7",
  learningTint: "#fdf8e6",
  gymTint: "#f6fbe9",
  drinksTint: "#eef8fe",
  neutralTint: "#f5f5f5",
};

export class Mask {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.b = new Uint8Array(w * h);
  }
  has(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.b[y * this.w + x] === 1;
  }
  add(x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = 1;
    return this;
  }
  remove(x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = 0;
    return this;
  }
  rect(x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.add(x + i, y + j);
    return this;
  }
  // Every pixel whose centre is within r of (cx, cy).
  disk(cx, cy, r) {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r2 + 1e-6) this.add(x, y);
    return this;
  }
  // A brush of the given width: 1 = one pixel, 2 = 2x2, 3 = plus, 4 = 4x4 without corners.
  brush(x, y, width) {
    if (width <= 1) return this.add(x, y);
    if (width === 2) return this.rect(x, y, 2, 2);
    if (width === 3) return this.rect(x - 1, y, 3, 1).rect(x, y - 1, 1, 3);
    if (width === 4) return this.rect(x - 1, y, 4, 2).rect(x, y - 1, 2, 4);
    return this.disk(x, y, width / 2 - 0.3);
  }
  // A limb: the brush dragged along a straight line between two integer points.
  limb(x0, y0, x1, y1, width) {
    for (const [x, y] of linePoints(x0, y0, x1, y1)) this.brush(x, y, width);
    return this;
  }
  // Disks along a segment with a radius that goes from r0 to r1.
  taper(x0, y0, x1, y1, r0, r1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.disk(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t);
    }
    return this;
  }
  union(m) {
    for (let i = 0; i < this.b.length; i++) if (m.b[i]) this.b[i] = 1;
    return this;
  }
  each(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.b[y * this.w + x]) fn(x, y);
  }
}

export function linePoints(x0, y0, x1, y1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const pts = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pts.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return pts;
}

export class Grid {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
    this.owner = new Array(w * h).fill(null);
    this.layer = null; // tag given to the pixels drawn from now on
    this.record = null; // when set to {}, each layer is also kept whole, unhidden by later ones
  }
  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  get(x, y) {
    return this.inside(x, y) ? this.px[y * this.w + x] : null;
  }
  set(x, y, c) {
    if (!this.inside(x, y) || c === undefined) return this;
    this.px[y * this.w + x] = c;
    this.owner[y * this.w + x] = c === null ? null : this.layer;
    if (this.record && this.layer) (this.record[this.layer] ??= new Grid(this.w, this.h)).px[y * this.w + x] = c;
    return this;
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  line(x0, y0, x1, y1, c) {
    for (const [x, y] of linePoints(x0, y0, x1, y1)) this.set(x, y, c);
    return this;
  }
  // Rows of characters; the legend maps a character to a colour name. "." is transparent.
  art(rows, legend, dx = 0, dy = 0) {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch !== "." && ch !== " ") this.set(dx + i, dy + j, legend[ch]);
      });
    });
    return this;
  }
  // A filled shape with a one-pixel outline (4 neighbours). fill is a colour name
  // or a function (x, y) => colour name.
  stamp(mask, fill, outline = "ink") {
    if (outline)
      mask.each((x, y) => {
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (!mask.has(x + i, y + j)) this.set(x + i, y + j, outline);
      });
    mask.each((x, y) => this.set(x, y, typeof fill === "function" ? fill(x, y) : fill));
    return this;
  }
  blit(src, dx = 0, dy = 0) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.px[y * src.w + x];
        if (c !== null && this.inside(dx + x, dy + y)) {
          this.px[(dy + y) * this.w + dx + x] = c;
          this.owner[(dy + y) * this.w + dx + x] = src.owner[y * src.w + x];
        }
      }
    return this;
  }
  // Only the pixels drawn by the given layers.
  only(layers) {
    const g = new Grid(this.w, this.h);
    for (let i = 0; i < this.px.length; i++)
      if (this.px[i] !== null && layers.includes(this.owner[i])) g.px[i] = this.px[i];
    return g;
  }
  crop(x, y, w, h) {
    const g = new Grid(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.px[j * w + i] = this.get(x + i, y + j);
    return g;
  }
  // One flat colour for every drawn pixel (locked silhouettes).
  flat(c) {
    const g = new Grid(this.w, this.h);
    for (let i = 0; i < this.px.length; i++) if (this.px[i] !== null) g.px[i] = c;
    return g;
  }
  count() {
    return this.px.filter((c) => c !== null).length;
  }
  // PNG, 8-bit RGBA, at an integer scale. background is a colour name or null.
  toPNG(scale = 1, background = null) {
    const W = this.w * scale, H = this.h * scale;
    const raw = Buffer.alloc((W * 4 + 1) * H);
    const rgba = (name) => {
      const hex = COLORS[name] ?? name;
      if (!hex) return [0, 0, 0, 0];
      return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255];
    };
    for (let y = 0; y < H; y++) {
      const row = y * (W * 4 + 1);
      raw[row] = 0;
      for (let x = 0; x < W; x++) {
        const c = this.px[Math.floor(y / scale) * this.w + Math.floor(x / scale)] ?? background;
        const [r, g, b, a] = c ? rgba(c) : [0, 0, 0, 0];
        raw.writeUInt8(r, row + 1 + x * 4);
        raw.writeUInt8(g, row + 2 + x * 4);
        raw.writeUInt8(b, row + 3 + x * 4);
        raw.writeUInt8(a, row + 4 + x * 4);
      }
    }
    const chunk = (type, data) => {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(data.length);
      const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
      const crc = Buffer.alloc(4);
      crc.writeUInt32BE(zlib.crc32(body) >>> 0);
      return Buffer.concat([len, body, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(W, 0);
    ihdr.writeUInt32BE(H, 4);
    ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", ihdr),
      chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }
  dataURL(scale = 1, background = null) {
    return "data:image/png;base64," + this.toPNG(scale, background).toString("base64");
  }
}

// Several grids of the same size side by side, as one strip.
export function strip(grids) {
  const g = new Grid(grids.reduce((n, s) => n + s.w, 0), Math.max(...grids.map((s) => s.h)));
  let x = 0;
  for (const s of grids) {
    g.blit(s, x, 0);
    x += s.w;
  }
  return g;
}

// A 3x5 pixel alphabet, for the speech bubble and for numbers on badges.
const FONT = {
  a: "010101111101101", b: "110101110101110", c: "011100100100011", d: "110101101101110",
  e: "111100110100111", f: "111100110100100", g: "011100101101011", h: "101101111101101",
  i: "111010010010111", j: "001001001101010", k: "101101110101101", l: "100100100100111",
  m: "101111111101101", n: "110101101101101", o: "010101101101010", p: "110101110100100",
  q: "010101101011001", r: "110101110101101", s: "011100010001110", t: "111010010010010",
  u: "101101101101111", v: "101101101101010", w: "101101111111101", x: "101101010101101",
  y: "101101010010010", z: "111001010100111",
  0: "111101101101111", 1: "010110010010111", 2: "110001010100111", 3: "110001010001110",
  4: "101101111001001", 5: "111100110001110", 6: "011100110101010", 7: "111001010010010",
  8: "010101010101010", 9: "010101011001110",
};
export function text(grid, str, x, y, c) {
  for (const ch of str.toLowerCase()) {
    const bits = FONT[ch];
    if (bits) for (let i = 0; i < 15; i++) if (bits[i] === "1") grid.set(x + (i % 3), y + Math.floor(i / 3), c);
    x += 4;
  }
  return grid;
}
export const textWidth = (str) => str.length * 4 - 1;
