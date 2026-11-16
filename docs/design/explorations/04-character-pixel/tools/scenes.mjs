// Direction C: a 64 x 48 scene per stage. The 48 x 48 character cell sits in it
// with 8 pixels free on each side. Scenery only uses the three lightest greys,
// so the character stays the darkest thing in the picture.
import { Grid, Mask } from "./pixel.mjs";
import { CELL, GROUND_Y, drawCharacter, drawProp } from "./character.mjs";

export const SCENE_W = 64;
export const SCENE_H = 48;
export const SCENE_DX = 8;
export const SCENE_NAMES = ["Forest floor", "Savanna", "Cave mouth", "Fruit grove", "Field and hut", "Workshop", "Office"];

const M = () => new Mask(SCENE_W, SCENE_H);
const LINE = "shade";

function floor(g, fill = "mist") {
  g.rect(0, GROUND_Y, SCENE_W, 1, "ground");
  g.rect(0, GROUND_Y + 1, SCENE_W, SCENE_H - GROUND_Y - 1, fill);
}
function tuft(g, x, c = LINE) {
  g.set(x, GROUND_Y - 1, c).set(x - 1, GROUND_Y - 2, c).set(x + 1, GROUND_Y - 2, c).set(x, GROUND_Y - 3, c);
}

const SCENES = [
  // 0 Forest floor: a trunk, the canopy overhead, a hanging vine, ferns.
  (g) => {
    g.stamp(M().disk(14, -4, 8).disk(27, -6, 8).disk(41, -4, 9).disk(55, -2, 9).disk(63, 4, 5), "mist", LINE);
    g.stamp(M().rect(0, 0, 7, 44).rect(7, 39, 2, 5).rect(9, 42, 2, 2), "mist", LINE);
    g.rect(2, 8, 1, 9, "tone").rect(4, 22, 1, 11, "tone").rect(3, 36, 1, 5, "tone");
    g.line(52, 7, 52, 17, LINE).set(53, 17, LINE).set(51, 12, LINE);
    for (const x of [50, 56, 60]) tuft(g, x);
    g.line(57, 43, 61, 37, LINE).line(57, 43, 55, 38, LINE).line(57, 43, 58, 36, LINE);
    floor(g);
  },
  // 1 Savanna: a far flat-topped tree, the horizon, a low sun, dry grass.
  (g) => {
    g.rect(0, 37, SCENE_W, 1, "mist");
    g.stamp(M().rect(46, 21, 16, 3).rect(49, 19, 10, 2).rect(44, 23, 6, 1).rect(58, 23, 5, 1), "mist", LINE);
    g.line(54, 25, 54, 37, LINE).line(54, 29, 50, 25, LINE).line(54, 30, 58, 25, LINE);
    for (const [x, y] of [[9, 5], [10, 5], [11, 5], [12, 5], [8, 6], [13, 6], [7, 7], [14, 7], [7, 8], [14, 8], [7, 9], [14, 9], [7, 10], [14, 10], [8, 11], [13, 11], [9, 12], [10, 12], [11, 12], [12, 12]])
      g.set(x, y, LINE);
    for (const x of [3, 8, 47, 59]) tuft(g, x);
    g.stamp(M().rect(39, 41, 5, 3).rect(40, 40, 3, 1), "mist", LINE);
    floor(g);
  },
  // 2 Cave mouth: the opening behind, a rock, a small fire.
  (g) => {
    const cave = M();
    for (let y = 0; y < GROUND_Y; y++) for (let x = 0; x < SCENE_W; x++) if ((x - 14) ** 2 / 1.25 + (y - 40) ** 2 <= 28 ** 2) cave.add(x, y);
    g.stamp(cave, "mist", LINE);
    g.rect(4, 22, 3, 1, "tone").rect(9, 30, 4, 1, "tone").rect(30, 26, 3, 1, "tone").rect(2, 37, 5, 1, "tone").rect(24, 19, 4, 1, "tone");
    g.stamp(M().rect(52, 33, 3, 6).rect(51, 36, 5, 3).rect(53, 31, 1, 2), "paper", LINE);
    g.set(53, 36, "tone").set(53, 37, "tone");
    g.line(49, 43, 57, 40, LINE).line(57, 43, 49, 40, LINE);
    g.stamp(M().rect(59, 41, 4, 3).rect(60, 40, 2, 1), "mist", LINE);
    floor(g);
  },
  // 3 Fruit grove: the tree of the stage, a second one far off, a basket.
  (g) => {
    g.rect(0, 38, 30, 1, "mist");
    g.stamp(M().disk(7, 24, 5.2).disk(11, 27, 3.4), "mist", LINE);
    g.line(8, 30, 8, 43, LINE);
    g.set(5, 22, "shade").set(9, 25, "shade").set(11, 28, "shade");
    g.stamp(M().rect(57, 40, 6, 3).rect(58, 43, 4, 1), "paper", LINE);
    g.rect(58, 39, 2, 1, "shade").rect(61, 39, 1, 1, "shade");
    for (const x of [2, 20, 54]) tuft(g, x);
    floor(g);
  },
  // 4 Field and hut: a thatched hut, sprouts in rows, furrows in the soil.
  (g) => {
    g.stamp(M().rect(1, 31, 12, 13), "mist", LINE);
    const roof = M();
    for (let y = 21; y <= 31; y++) roof.rect(7 - (y - 21), y, 2 * (y - 21) + 1, 1);
    g.stamp(roof, "tone", LINE);
    g.stamp(M().rect(5, 37, 3, 7), "paper", LINE);
    for (const x of [44, 50, 56, 62]) g.set(x, 43, LINE).set(x, 42, LINE).set(x - 1, 41, LINE).set(x + 1, 41, LINE);
    floor(g);
    for (let x = 0; x < SCENE_W; x += 4) g.rect(x, 46, 2, 1, "ground");
  },
  // 5 Workshop: a window, tools on the wall, a bench.
  (g) => {
    g.stamp(M().rect(1, 9, 11, 12), "mist", LINE);
    g.rect(6, 9, 1, 12, LINE).rect(1, 14, 11, 1, LINE);
    g.rect(44, 10, 1, 9, LINE).stamp(M().rect(42, 8, 5, 2), "tone", LINE);
    g.line(51, 9, 58, 9, LINE).line(51, 9, 51, 17, LINE).line(51, 17, 58, 10, LINE);
    g.rect(61, 8, 1, 10, LINE).rect(60, 8, 3, 1, LINE);
    g.stamp(M().rect(40, 30, 23, 1), "tone", LINE);
    g.stamp(M().rect(42, 32, 1, 11), "tone", LINE);
    g.stamp(M().rect(60, 32, 1, 11), "tone", LINE);
    g.stamp(M().rect(47, 25, 6, 4), "mist", LINE);
    g.rect(55, 27, 4, 1, LINE).rect(56, 28, 2, 1, LINE);
    floor(g);
  },
  // 6 Office: a window on roofs, a clock, a plant beside the desk.
  (g) => {
    g.stamp(M().rect(1, 7, 13, 15), "paper", LINE);
    g.rect(2, 15, 3, 7, "mist").rect(5, 12, 4, 10, "tone").rect(9, 17, 4, 5, "mist").rect(6, 14, 1, 1, "paper").rect(6, 17, 1, 1, "paper");
    g.rect(1, 7, 13, 1, LINE).rect(7, 7, 1, 15, LINE);
    for (const [x, y] of [[58, 6], [59, 6], [60, 6], [57, 7], [61, 7], [56, 8], [62, 8], [56, 9], [62, 9], [56, 10], [62, 10], [57, 11], [61, 11], [58, 12], [59, 12], [60, 12]])
      g.set(x, y, LINE);
    g.set(59, 9, LINE).set(59, 8, LINE).set(60, 9, LINE);
    g.stamp(M().rect(58, 39, 4, 4).rect(57, 38, 6, 1), "tone", LINE);
    g.line(60, 37, 60, 31, LINE).line(60, 34, 57, 30, LINE).line(60, 33, 63, 29, LINE).line(60, 31, 59, 27, LINE);
    floor(g);
  },
];

export function drawScene(stage) {
  const g = new Grid(SCENE_W, SCENE_H);
  g.layer = "scene";
  SCENES[stage](g);
  return g;
}

// Scene, prop and character as one 64 x 48 picture.
export function drawSceneCell(o = {}) {
  const stage = o.stage ?? 6;
  const g = drawScene(stage);
  if ((o.anim ?? "idle") === "idle") g.blit(drawProp(stage, "B"), SCENE_DX, 0);
  g.blit(drawCharacter({ ...o, dir: "B" }).grid, SCENE_DX, 0);
  return g;
}

export { CELL };
