import { describe, expect, it } from "vitest";
import { usualSize, type DrinkLine } from "./drink-lines";

const BEERS: readonly DrinkLine[] = [
  { type: "beer", sizeMl: 500, abvPercent: 5, quantity: 1 },
  { type: "beer", sizeMl: 330, abvPercent: 5, quantity: 3 },
  { type: "beer", sizeMl: 250, abvPercent: 8.5, quantity: 4 },
];

describe("usualSize", () => {
  it("picks the size served most at the given ABV", () => {
    expect(usualSize(BEERS, "beer", 5, 500)).toBe(330);
    expect(usualSize(BEERS, "beer", 8.5, 500)).toBe(250);
  });

  it("keeps the first size on a tie", () => {
    const tie: readonly DrinkLine[] = [
      { type: "soda", sizeMl: 330, abvPercent: null, quantity: 2 },
      { type: "soda", sizeMl: 250, abvPercent: null, quantity: 2 },
    ];
    expect(usualSize(tie, "soda", null, 330)).toBe(330);
  });

  it("falls back on the default size without a serving", () => {
    expect(usualSize(BEERS, "beer", 6, 500)).toBe(500);
    expect(usualSize([], "soda", null, 330)).toBe(330);
    expect(usualSize([], "coffee", null, null)).toBeNull();
  });
});
