// Badges: a 32 x 32 cell, one body shape per category, a pictogram in the
// middle, and a frame that gains one thing per tier:
//   bronze    a plain outline
//   silver    + an inner line
//   gold      + a grey rim between the two lines, and a ribbon end below
//   platinum  + a laurel sprig on each side
//   diamond   + a solid rim and a gem on top
// The tier never depends on colour.
import { Grid, Mask } from "./pixel.mjs";

export const BADGE = 32;
export const TIERS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond"];

const C = 15.5;
const SHAPES = {
  circle: (x, y) => (x - C) ** 2 + (y - C) ** 2 <= 10.2 ** 2,
  arch: (x, y) => (y <= 15 ? (x - C) ** 2 + (y - 15.5) ** 2 <= 10.2 ** 2 : x >= 6 && x <= 25 && y <= 25 && !(y === 25 && (x === 6 || x === 25))),
  trapezoid: (x, y) => y >= 6 && y <= 25 && Math.abs(x - C) <= 5.5 + ((y - 6) * 4.5) / 19 && !(y === 6 && Math.abs(x - C) > 4.5),
  octagon: (x, y) => x >= 6 && x <= 25 && y >= 6 && y <= 25 && Math.abs(x - C) + Math.abs(y - C) <= 14.5,
  bookmark: (x, y) => x >= 7 && x <= 24 && y >= 6 && y <= 26 && y <= 21.5 + Math.abs(x - C) * 0.6,
  diamond: (x, y) => Math.abs(x - C) + Math.abs(y - C) <= 11,
  cap: (x, y) => {
    if ((x - C) ** 2 + (y - C) ** 2 <= 8.6 ** 2) return true;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6 + Math.PI / 12;
      if ((x - C - 9.2 * Math.cos(a)) ** 2 + (y - C - 9.2 * Math.sin(a)) ** 2 <= 1.9 ** 2) return true;
    }
    return false;
  },
  square: (x, y) => x >= 6 && x <= 25 && y >= 6 && y <= 25 && !((x < 8 || x > 23) && (y < 8 || y > 23) && Math.abs(x - C) + Math.abs(y - C) > 17.5),
};

// X is the main colour of the pictogram, o its second tone.
const PICTOS = {
  shoe: ["..XXX.......", "..XXXX......", "..XXXXX.....", "..XXXoXX....", ".XXXXXoXXX..", ".XXXXXXXXXXX", ".XXXXXXXXXXX", "KKKKKKKKKKKK"],
  moon: ["...XXXX.", "..XXX...", ".XXX....", ".XXX....", ".XXX....", ".XXXX..X", "..XXXXXX", "...XXXX."],
  arrow: ["...XX...", "...XX...", "...XX...", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX...", "........", "oooooooo"],
  dumbbell: [".XX.....XX.", "XXX.....XXX", "XXXoooooXXX", "XXXoooooXXX", "XXX.....XXX", ".XX.....XX."],
  book: ["XXXX.....XXXX", "X...XX.XX...X", "X.oo..X..oo.X", "X.....X.....X", "X.oo..X..oo.X", "X.....X.....X", "XXXXXXXXXXXXX"],
  people: ["..XX....oo.", "..XX....oo.", "...........", ".XXXX..oooo", "XXXXXXoooooo".slice(0, 11), "XXXXXXooooo"],
  glass: ["K.....K", "K.....K", "KXXXXXK", "KXXXXXK", ".KXXXK.", ".KXXXK.", ".KKKKK."],
  check: ["........X", ".......XX", "X.....XX.", "XX...XX..", ".XX.XX...", "..XXX....", "...X....."],
};

export const CATEGORIES = [
  { key: "running", name: "Running", shape: "circle", picto: "shoe", area: "activity" },
  { key: "sleep", name: "Sleep", shape: "arch", picto: "moon", area: "sleep" },
  { key: "weight", name: "Weight", shape: "trapezoid", picto: "arrow", area: "body" },
  { key: "gym", name: "Gym", shape: "octagon", picto: "dumbbell", area: "gym" },
  { key: "learning", name: "Learning", shape: "bookmark", picto: "book", area: "learning" },
  { key: "social", name: "Social", shape: "diamond", picto: "people", area: "social" },
  { key: "drinks", name: "Drinks", shape: "cap", picto: "glass", area: "drinks" },
  { key: "logging", name: "Logging", shape: "square", picto: "check", area: "neutral" },
];

function shapeMask(name) {
  const m = new Mask(BADGE, BADGE);
  for (let y = 0; y < BADGE; y++) for (let x = 0; x < BADGE; x++) if (SHAPES[name](x, y)) m.add(x, y);
  return m;
}
function erode(mask) {
  const m = new Mask(mask.w, mask.h);
  mask.each((x, y) => {
    if (mask.has(x + 1, y) && mask.has(x - 1, y) && mask.has(x, y + 1) && mask.has(x, y - 1)) m.add(x, y);
  });
  return m;
}

// dir "A": ink and greys, one accent pixel. "B": the pictogram in the area colour.
// "C": the same on the area tint.
export function drawBadge({ category, tier = 0, dir = "B", locked = false }) {
  const cat = typeof category === "string" ? CATEGORIES.find((c) => c.key === category) : category;
  const g = new Grid(BADGE, BADGE);
  const body = shapeMask(cat.shape);
  const e1 = erode(body), e2 = erode(e1);

  // Behind the body: ribbon tails, laurels.
  if (tier >= 2) {
    // One ribbon end below the body, with a swallow-tail notch.
    const tail = new Mask(BADGE, BADGE).rect(11, 20, 10, 11);
    for (const [x, y] of [[13, 30], [14, 30], [15, 30], [16, 30], [17, 30], [18, 30], [14, 29], [15, 29], [16, 29], [17, 29], [15, 28], [16, 28]]) tail.remove(x, y);
    g.stamp(tail, "tone");
  }
  if (tier >= 3) {
    for (const s of [-1, 1]) {
      const X = (x) => (s < 0 ? x : 31 - x);
      // A stem that follows the side of the body, with five leaves on its outer side.
      const stem = [5, 4, 4, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5];
      stem.forEach((x, i) => {
        const y = 26 - i;
        g.set(X(x), y, "ink");
        if (i % 3 === 2 && i < 17) g.set(X(x - 1), y, "ink").set(X(x - 2), y, "ink").set(X(x - 1), y - 1, "ink").set(X(x - 2), y - 1, "ink");
      });
    }
  }

  // The body: outline, rim, inner line.
  const fill = dir === "C" && !locked ? cat.area + "Tint" : "paper";
  g.stamp(body, fill);
  if (tier >= 2) body.each((x, y) => { if (!e1.has(x, y)) g.set(x, y, tier >= 4 ? "ink" : "shade"); });
  if (tier >= 1) e1.each((x, y) => { if (!e2.has(x, y)) g.set(x, y, "ink"); });

  // The pictogram.
  const rows = PICTOS[cat.picto];
  const w = rows[0].length, h = rows.length;
  const px = Math.round(C - w / 2 + 0.5), py = Math.round(C - h / 2 + 0.5) + (cat.shape === "bookmark" ? -2 : cat.shape === "trapezoid" ? 1 : 0);
  const main = dir === "A" ? "ink" : cat.area === "neutral" ? "ink" : cat.area;
  const second = dir === "A" ? "shade" : dir === "B" ? "ink" : "ink";
  g.art(rows, { X: main, o: second, K: "ink" }, px, py);
  if (dir === "A") {
    // The one accent pixel: the first pixel of the pictogram.
    const j = rows.findIndex((r) => r.includes("X"));
    g.set(px + rows[j].indexOf("X"), py + j, cat.area === "neutral" ? "neutral" : cat.area);
  }

  // On top: the gem and its sparks.
  if (tier >= 4) {
    g.art(["..K..", ".KWK.", "KWWSK", ".KSK.", "..K.."], { K: "ink", W: "paper", S: "shade" }, 13, 1);
  }

  if (locked) {
    const fade = { ink: "shade", dark: "shade", shade: "tone", tone: "mist", paper: "paper", mist: "mist" };
    for (let i = 0; i < g.px.length; i++) if (g.px[i] !== null) g.px[i] = fade[g.px[i]] ?? "tone";
  }
  return g;
}
