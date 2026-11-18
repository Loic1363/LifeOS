import { describe, expect, it } from "vitest";
import { CHEST_ARTWORK_NAME, COIN_ARTWORK_NAME, artworkUrl } from "./artwork";
import {
  CHEST_CELL,
  CHEST_CLOSED_FRAME,
  CHEST_FRAMES,
  CHEST_OPEN_FRAME,
  COIN_CELL,
  chestFrame,
  drawChest,
  drawCoin,
} from "./chest";
import type { PixelColor, PixelGrid } from "./grid";
import { planChest, planCoin } from "./plan";

const GREYS: readonly PixelColor[] = [
  "paper",
  "ink",
  "dark",
  "shade",
  "tone",
  "mist",
  "ground",
];

const FRAMES = Array.from({ length: CHEST_FRAMES }, (_, frame) => frame);

function colorsOf(grid: PixelGrid): ReadonlySet<PixelColor> {
  const colors = new Set<PixelColor>();
  grid.each((_x, _y, color) => colors.add(color));
  return colors;
}

function countOf(grid: PixelGrid, wanted: PixelColor): number {
  let count = 0;
  grid.each((_x, _y, color) => {
    count += color === wanted ? 1 : 0;
  });
  return count;
}

function textOf(grid: PixelGrid): string {
  return grid
    .rows()
    .map((row) => row.map((color) => color ?? "-").join(" "))
    .join("\n");
}

function rowsOf(grid: PixelGrid, from: number, to: number): string {
  return textOf(grid).split("\n").slice(from, to).join("\n");
}

describe("drawChest", () => {
  it("draws five cells of 32 by 32: closed, three opening, open", () => {
    const cells = FRAMES.map(drawChest);

    expect(CHEST_FRAMES).toBe(5);
    expect(cells.map((grid) => [grid.width, grid.height])).toEqual(
      FRAMES.map(() => [CHEST_CELL, CHEST_CELL]),
    );
    expect(new Set(cells.map(textOf)).size).toBe(CHEST_FRAMES);
  });

  it("uses ink and the illustration greys only", () => {
    for (const frame of FRAMES) {
      const unexpected = [...colorsOf(drawChest(frame))].filter(
        (color) => !GREYS.includes(color),
      );

      expect(unexpected).toEqual([]);
    }
  });

  it("keeps the body still while the lid opens", () => {
    const body = rowsOf(drawChest(CHEST_CLOSED_FRAME), 22, 30);

    for (const frame of FRAMES) {
      expect(rowsOf(drawChest(frame), 22, 30)).toBe(body);
    }
  });

  it("shows nothing inside while it is closed, then its inside at every cell", () => {
    const inside = FRAMES.map((frame) => countOf(drawChest(frame), "dark"));

    expect(inside[CHEST_CLOSED_FRAME]).toBe(0);
    expect(inside.slice(1).every((pixels) => pixels > 0)).toBe(true);
    expect(new Set(inside).size).toBe(CHEST_FRAMES);
  });

  it("shows a first coin on the last opening cell and a heap when open", () => {
    const light = FRAMES.map((frame) => countOf(drawChest(frame), "paper"));
    const [closed = 0, , , almost = 0, opened = 0] = light;

    expect(almost).toBeGreaterThan(closed);
    expect(opened).toBeGreaterThan(almost + 30);
  });

  it("lifts the lid cell after cell", () => {
    const topRow = (grid: PixelGrid): number =>
      grid.rows().findIndex((row) => row.some((color) => color !== null));
    const tops = FRAMES.map((frame) => topRow(drawChest(frame)));

    expect(tops[CHEST_CLOSED_FRAME]).toBe(11);
    expect(tops[CHEST_OPEN_FRAME]).toBe(3);
    expect(Math.min(...tops)).toBe(tops[CHEST_OPEN_FRAME]);
  });

  it("stays on the closed or the open cell outside its five cells", () => {
    expect(chestFrame(-3)).toBe(CHEST_CLOSED_FRAME);
    expect(chestFrame(9)).toBe(CHEST_OPEN_FRAME);
    expect(textOf(drawChest(9))).toBe(textOf(drawChest(CHEST_OPEN_FRAME)));
    expect(textOf(drawChest(1.6))).toBe(textOf(drawChest(2)));
  });
});

describe("drawCoin", () => {
  it("is a round coin of 16 by 16 in ink and greys, the same left and right", () => {
    const coin = drawCoin();
    const mirrored = coin
      .rows()
      .every((row) => row.join() === [...row].reverse().join());

    expect([coin.width, coin.height]).toEqual([COIN_CELL, COIN_CELL]);
    expect([...colorsOf(coin)].sort()).toEqual(
      ["ink", "mist", "paper", "shade"].sort(),
    );
    expect(mirrored).toBe(true);
    expect(coin.get(0, 0)).toBeNull();
  });
});

describe("the chest artwork", () => {
  const sheet = "/api/artwork/files/chest/chest.png?v=1";
  const coin = "/api/artwork/files/chest/coin.svg?v=1";
  const artwork = new Map([
    ["chest/chest.png", sheet],
    ["chest/coin.svg", coin],
  ]);

  it("is named chest/chest and chest/coin", () => {
    expect(artworkUrl(artwork, CHEST_ARTWORK_NAME)).toBe(sheet);
    expect(artworkUrl(artwork, COIN_ARTWORK_NAME)).toBe(coin);
    expect(artworkUrl(new Map(), CHEST_ARTWORK_NAME)).toBeNull();
  });

  it("is generated without a drawn file", () => {
    const plan = planChest(2, null, new Map());

    expect(plan).toMatchObject({ width: CHEST_CELL, height: CHEST_CELL });
    expect(plan?.layers).toHaveLength(1);
    expect(plan?.layers[0]?.kind).toBe("grid");
    expect(planCoin(null, new Map())?.layers[0]?.kind).toBe("grid");
  });

  it("waits for a drawn file to load, and generates when it cannot be read", () => {
    expect(planChest(0, sheet, new Map())).toBeNull();
    expect(planCoin(coin, new Map())).toBeNull();
    expect(planChest(0, sheet, new Map([[sheet, null]]))?.layers[0]?.kind).toBe(
      "grid",
    );
  });

  it("shows the cell of the frame from a sheet of five cells", () => {
    const sizes = new Map([[sheet, { width: 320, height: 64 }]]);

    expect(planChest(3, sheet, sizes)?.layers[0]).toMatchObject({
      kind: "image",
      url: sheet,
      cells: 5,
      cell: 3,
    });
  });

  it("keeps a single drawn cell still", () => {
    const sizes = new Map([[sheet, { width: 32, height: 32 }]]);

    expect(planChest(4, sheet, sizes)?.layers[0]).toMatchObject({
      cells: 1,
      cell: 0,
    });
  });

  it("uses a drawn coin whole", () => {
    const sizes = new Map([[coin, { width: 16, height: 16 }]]);

    expect(planCoin(coin, sizes)?.layers[0]).toMatchObject({
      kind: "image",
      url: coin,
      width: COIN_CELL,
      height: COIN_CELL,
      cells: 1,
    });
  });
});
