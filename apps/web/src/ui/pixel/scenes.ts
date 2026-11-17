import {
  CHARACTER_CELL,
  type CharacterPose,
  GROUND_ROW,
  type StageNumber,
  drawCharacter,
  drawProp,
} from "./character";
import { type PixelColor, PixelGrid, PixelMask } from "./grid";

export const SCENE_WIDTH = 64;
export const SCENE_HEIGHT = CHARACTER_CELL;
export const SCENE_CHARACTER_OFFSET = 8;

export const SCENE_NAMES: Readonly<Record<StageNumber, string>> = {
  1: "Forest floor",
  2: "Savanna",
  3: "Cave mouth",
  4: "Fruit grove",
  5: "Field and hut",
  6: "Workshop",
  7: "Office",
};

const LINE: PixelColor = "shade";

const emptyMask = (): PixelMask => new PixelMask(SCENE_WIDTH, SCENE_HEIGHT);

function floor(grid: PixelGrid): void {
  grid.rect(0, GROUND_ROW, SCENE_WIDTH, 1, "ground");
  grid.rect(
    0,
    GROUND_ROW + 1,
    SCENE_WIDTH,
    SCENE_HEIGHT - GROUND_ROW - 1,
    "mist",
  );
}

function tuft(grid: PixelGrid, x: number): void {
  grid
    .set(x, GROUND_ROW - 1, LINE)
    .set(x - 1, GROUND_ROW - 2, LINE)
    .set(x + 1, GROUND_ROW - 2, LINE)
    .set(x, GROUND_ROW - 3, LINE);
}

function dots(
  grid: PixelGrid,
  points: readonly (readonly [number, number])[],
): void {
  for (const [x, y] of points) {
    grid.set(x, y, LINE);
  }
}

function forestFloor(grid: PixelGrid): void {
  grid.stamp(
    emptyMask()
      .disk(14, -4, 8)
      .disk(27, -6, 8)
      .disk(41, -4, 9)
      .disk(55, -2, 9)
      .disk(63, 4, 5),
    "mist",
    LINE,
  );
  grid.stamp(
    emptyMask().rect(0, 0, 7, 44).rect(7, 39, 2, 5).rect(9, 42, 2, 2),
    "mist",
    LINE,
  );
  grid
    .rect(2, 8, 1, 9, "tone")
    .rect(4, 22, 1, 11, "tone")
    .rect(3, 36, 1, 5, "tone");
  grid.line(52, 7, 52, 17, LINE).set(53, 17, LINE).set(51, 12, LINE);
  for (const x of [50, 56, 60]) {
    tuft(grid, x);
  }
  grid
    .line(57, 43, 61, 37, LINE)
    .line(57, 43, 55, 38, LINE)
    .line(57, 43, 58, 36, LINE);
  floor(grid);
}

function savanna(grid: PixelGrid): void {
  grid.rect(0, 37, SCENE_WIDTH, 1, "mist");
  grid.stamp(
    emptyMask()
      .rect(46, 21, 16, 3)
      .rect(49, 19, 10, 2)
      .rect(44, 23, 6, 1)
      .rect(58, 23, 5, 1),
    "mist",
    LINE,
  );
  grid
    .line(54, 25, 54, 37, LINE)
    .line(54, 29, 50, 25, LINE)
    .line(54, 30, 58, 25, LINE);
  dots(grid, [
    [9, 5],
    [10, 5],
    [11, 5],
    [12, 5],
    [8, 6],
    [13, 6],
    [7, 7],
    [14, 7],
    [7, 8],
    [14, 8],
    [7, 9],
    [14, 9],
    [7, 10],
    [14, 10],
    [8, 11],
    [13, 11],
    [9, 12],
    [10, 12],
    [11, 12],
    [12, 12],
  ]);
  for (const x of [3, 8, 47, 59]) {
    tuft(grid, x);
  }
  grid.stamp(emptyMask().rect(39, 41, 5, 3).rect(40, 40, 3, 1), "mist", LINE);
  floor(grid);
}

function caveMouth(grid: PixelGrid): void {
  const cave = emptyMask();
  for (let y = 0; y < GROUND_ROW; y++) {
    for (let x = 0; x < SCENE_WIDTH; x++) {
      if ((x - 14) ** 2 / 1.25 + (y - 40) ** 2 <= 28 ** 2) {
        cave.add(x, y);
      }
    }
  }
  grid.stamp(cave, "mist", LINE);
  grid
    .rect(4, 22, 3, 1, "tone")
    .rect(9, 30, 4, 1, "tone")
    .rect(30, 26, 3, 1, "tone")
    .rect(2, 37, 5, 1, "tone")
    .rect(24, 19, 4, 1, "tone");
  grid.stamp(
    emptyMask().rect(52, 33, 3, 6).rect(51, 36, 5, 3).rect(53, 31, 1, 2),
    "paper",
    LINE,
  );
  grid.set(53, 36, "tone").set(53, 37, "tone");
  grid.line(49, 43, 57, 40, LINE).line(57, 43, 49, 40, LINE);
  grid.stamp(emptyMask().rect(59, 41, 4, 3).rect(60, 40, 2, 1), "mist", LINE);
  floor(grid);
}

function fruitGrove(grid: PixelGrid): void {
  grid.rect(0, 38, 30, 1, "mist");
  grid.stamp(emptyMask().disk(7, 24, 5.2).disk(11, 27, 3.4), "mist", LINE);
  grid.line(8, 30, 8, 43, LINE);
  grid.set(5, 22, "shade").set(9, 25, "shade").set(11, 28, "shade");
  grid.stamp(emptyMask().rect(57, 40, 6, 3).rect(58, 43, 4, 1), "paper", LINE);
  grid.rect(58, 39, 2, 1, "shade").rect(61, 39, 1, 1, "shade");
  for (const x of [2, 20, 54]) {
    tuft(grid, x);
  }
  floor(grid);
}

function fieldAndHut(grid: PixelGrid): void {
  grid.stamp(emptyMask().rect(1, 31, 12, 13), "mist", LINE);
  const roof = emptyMask();
  for (let y = 21; y <= 31; y++) {
    roof.rect(7 - (y - 21), y, 2 * (y - 21) + 1, 1);
  }
  grid.stamp(roof, "tone", LINE);
  grid.stamp(emptyMask().rect(5, 37, 3, 7), "paper", LINE);
  for (const x of [44, 50, 56, 62]) {
    grid
      .set(x, 43, LINE)
      .set(x, 42, LINE)
      .set(x - 1, 41, LINE)
      .set(x + 1, 41, LINE);
  }
  floor(grid);
  for (let x = 0; x < SCENE_WIDTH; x += 4) {
    grid.rect(x, 46, 2, 1, "ground");
  }
}

function workshop(grid: PixelGrid): void {
  grid.stamp(emptyMask().rect(1, 9, 11, 12), "mist", LINE);
  grid.rect(6, 9, 1, 12, LINE).rect(1, 14, 11, 1, LINE);
  grid
    .rect(44, 10, 1, 9, LINE)
    .stamp(emptyMask().rect(42, 8, 5, 2), "tone", LINE);
  grid
    .line(51, 9, 58, 9, LINE)
    .line(51, 9, 51, 17, LINE)
    .line(51, 17, 58, 10, LINE);
  grid.rect(61, 8, 1, 10, LINE).rect(60, 8, 3, 1, LINE);
  grid.stamp(emptyMask().rect(40, 30, 23, 1), "tone", LINE);
  grid.stamp(emptyMask().rect(42, 32, 1, 11), "tone", LINE);
  grid.stamp(emptyMask().rect(60, 32, 1, 11), "tone", LINE);
  grid.stamp(emptyMask().rect(47, 25, 6, 4), "mist", LINE);
  grid.rect(55, 27, 4, 1, LINE).rect(56, 28, 2, 1, LINE);
  floor(grid);
}

function office(grid: PixelGrid): void {
  grid.stamp(emptyMask().rect(1, 7, 13, 15), "paper", LINE);
  grid
    .rect(2, 15, 3, 7, "mist")
    .rect(5, 12, 4, 10, "tone")
    .rect(9, 17, 4, 5, "mist")
    .rect(6, 14, 1, 1, "paper")
    .rect(6, 17, 1, 1, "paper");
  grid.rect(1, 7, 13, 1, LINE).rect(7, 7, 1, 15, LINE);
  dots(grid, [
    [58, 6],
    [59, 6],
    [60, 6],
    [57, 7],
    [61, 7],
    [56, 8],
    [62, 8],
    [56, 9],
    [62, 9],
    [56, 10],
    [62, 10],
    [57, 11],
    [61, 11],
    [58, 12],
    [59, 12],
    [60, 12],
  ]);
  grid.set(59, 9, LINE).set(59, 8, LINE).set(60, 9, LINE);
  grid.stamp(emptyMask().rect(58, 39, 4, 4).rect(57, 38, 6, 1), "tone", LINE);
  grid
    .line(60, 37, 60, 31, LINE)
    .line(60, 34, 57, 30, LINE)
    .line(60, 33, 63, 29, LINE)
    .line(60, 31, 59, 27, LINE);
  floor(grid);
}

const SCENES: Readonly<Record<StageNumber, (grid: PixelGrid) => void>> = {
  1: forestFloor,
  2: savanna,
  3: caveMouth,
  4: fruitGrove,
  5: fieldAndHut,
  6: workshop,
  7: office,
};

export function drawScene(stage: StageNumber): PixelGrid {
  const grid = new PixelGrid(SCENE_WIDTH, SCENE_HEIGHT);
  grid.layer = "scene";
  SCENES[stage](grid);
  return grid;
}

export function drawSceneCell(pose: CharacterPose): PixelGrid {
  const grid = drawScene(pose.stage);
  if ((pose.animation ?? "idle") === "idle") {
    grid.blit(drawProp(pose.stage), SCENE_CHARACTER_OFFSET, 0);
  }
  return grid.blit(drawCharacter(pose).grid, SCENE_CHARACTER_OFFSET, 0);
}
