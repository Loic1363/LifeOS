import { type PixelColor, PixelGrid, PixelMask } from "./grid";

export const CHEST_CELL = 32;
export const CHEST_FRAMES = 5;
export const CHEST_CLOSED_FRAME = 0;
export const CHEST_OPEN_FRAME = CHEST_FRAMES - 1;
export const COIN_CELL = 16;

const BODY = { x: 5, y: 18, width: 22, height: 11 } as const;
const GROUND_ROW = 29;
const BAND_COLUMNS = [9, 21] as const;
const BAND_WIDTH = 2;
const LOCK_WIDTH = 4;
const LOCK_COLUMN = 14;

interface Lid {
  readonly y: number;
  readonly height: number;
  readonly inside: boolean;
}

const LIDS: readonly Lid[] = [
  { y: 11, height: 8, inside: false },
  { y: 9, height: 8, inside: false },
  { y: 6, height: 7, inside: false },
  { y: 7, height: 10, inside: true },
  { y: 3, height: 14, inside: true },
];

const COINS_SHOWN: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [],
  [],
  [[16, 15]],
  [
    [13, 10],
    [19, 10],
    [10, 15],
    [16, 15],
    [22, 15],
  ],
];

const SPARKLES: readonly (readonly [number, number])[] = [
  [9, 6],
  [23, 6],
  [16, 6],
];

function roundedBox(
  grid: PixelGrid,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: PixelColor,
): void {
  grid.rect(x + 1, y, width - 2, height, "ink");
  grid.rect(x, y + 1, width, height - 2, "ink");
  grid.rect(x + 1, y + 1, width - 2, height - 2, fill);
}

function drawBands(grid: PixelGrid, y: number, height: number): void {
  for (const column of BAND_COLUMNS) {
    grid.rect(column, y, BAND_WIDTH, height, "shade");
  }
}

function drawBody(grid: PixelGrid): void {
  grid.rect(BODY.x - 1, GROUND_ROW, BODY.width + 2, 1, "ground");
  roundedBox(grid, BODY.x, BODY.y, BODY.width, BODY.height, "tone");
  grid.rect(BODY.x + 1, BODY.y + BODY.height - 3, BODY.width - 2, 2, "shade");
  drawBands(grid, BODY.y + 1, BODY.height - 2);
}

function drawLock(grid: PixelGrid, y: number, height: number): void {
  grid.rect(LOCK_COLUMN, y, LOCK_WIDTH, height, "ink");
  grid.rect(LOCK_COLUMN + 1, y + 1, LOCK_WIDTH - 2, 1, "paper");
}

function drawSmallCoin(grid: PixelGrid, x: number, y: number): void {
  grid.rect(x - 1, y - 2, 3, 5, "ink");
  grid.rect(x - 2, y - 1, 5, 3, "ink");
  grid.rect(x - 1, y - 1, 3, 3, "paper");
}

function drawSparkle(grid: PixelGrid, x: number, y: number): void {
  grid.rect(x - 1, y, 3, 1, "paper");
  grid.rect(x, y - 1, 1, 3, "paper");
}

function drawLid(grid: PixelGrid, lid: Lid): void {
  if (lid.inside) {
    roundedBox(grid, BODY.x, lid.y, BODY.width, lid.height, "shade");
    grid.rect(BODY.x + 2, lid.y + 2, BODY.width - 4, lid.height - 3, "dark");
    return;
  }
  roundedBox(grid, BODY.x - 1, lid.y, BODY.width + 2, lid.height, "mist");
  drawBands(grid, lid.y + 1, lid.height - 2);
}

export function chestFrame(frame: number): number {
  return Math.min(CHEST_OPEN_FRAME, Math.max(CHEST_CLOSED_FRAME, frame));
}

export function drawChest(frame: number): PixelGrid {
  const shown = chestFrame(Math.round(frame));
  const lid = LIDS[shown] ?? { y: 11, height: 8, inside: false };
  const grid = new PixelGrid(CHEST_CELL, CHEST_CELL);
  const lidBottom = lid.y + lid.height;
  if (lid.inside) {
    drawLid(grid, lid);
  } else if (lidBottom < BODY.y) {
    grid.rect(
      BODY.x + 1,
      lidBottom,
      BODY.width - 2,
      BODY.y - lidBottom,
      "dark",
    );
  }
  for (const [x, y] of COINS_SHOWN[shown] ?? []) {
    drawSmallCoin(grid, x, y);
  }
  drawBody(grid);
  if (!lid.inside) {
    drawLid(grid, lid);
    drawLock(grid, lidBottom - 3, shown === CHEST_CLOSED_FRAME ? 6 : 3);
  } else {
    drawLock(grid, BODY.y, 3);
  }
  if (shown === CHEST_OPEN_FRAME) {
    for (const [x, y] of SPARKLES) {
      drawSparkle(grid, x, y);
    }
  }
  return grid;
}

const COIN_CENTER = 7.5;
const COIN_RADIUS = 5.5;
const COIN_INNER_RADIUS = 3.5;

export function drawCoin(): PixelGrid {
  const grid = new PixelGrid(COIN_CELL, COIN_CELL);
  grid.stamp(
    new PixelMask(COIN_CELL, COIN_CELL).disk(
      COIN_CENTER,
      COIN_CENTER,
      COIN_RADIUS,
    ),
    "mist",
  );
  grid.stamp(
    new PixelMask(COIN_CELL, COIN_CELL).disk(
      COIN_CENTER,
      COIN_CENTER,
      COIN_INNER_RADIUS,
    ),
    "paper",
    "shade",
  );
  grid.rect(7, 5, 2, 6, "ink");
  return grid;
}
