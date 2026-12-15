import { describe, expect, it } from "vitest";
import { isOnTheGrid, tilesAcross, zoomIsWithin } from "./map-tile.js";

describe("the grid of a map", () => {
  it("doubles its tiles across at each zoom", () => {
    expect([0, 1, 12].map(tilesAcross)).toEqual([1, 2, 4096]);
  });

  it("holds the whole positions from 0 to the last tile", () => {
    expect(isOnTheGrid(0, 0)).toBe(true);
    expect(isOnTheGrid(1, 0)).toBe(false);
    expect(isOnTheGrid(4095, 12)).toBe(true);
    expect(isOnTheGrid(4096, 12)).toBe(false);
    expect(isOnTheGrid(-1, 12)).toBe(false);
    expect(isOnTheGrid(0.5, 12)).toBe(false);
  });
});

describe("a zoom", () => {
  it("is within a range, both ends included", () => {
    const range = { minZoom: 2, maxZoom: 12 };
    expect([1, 2, 12, 13].map((zoom) => zoomIsWithin(zoom, range))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
});
