import { describe, expect, it } from "vitest";
import {
  averageRanks,
  cosineOf,
  independentDirections,
  resemblanceAfter,
  residualsOf,
} from "./rank-correlation.js";

describe("averageRanks", () => {
  it("ranks values and shares the rank of equal ones", () => {
    expect(averageRanks([30, 10, 20])).toEqual([2, 0, 1]);
    expect(averageRanks([0, 5, 0, 0])).toEqual([1, 3, 1, 1]);
    expect(averageRanks([])).toEqual([]);
  });
});

describe("residualsOf", () => {
  it("removes a level and a straight trend entirely", () => {
    const habits = independentDirections([
      [1, 1, 1, 1],
      [0, 1, 2, 3],
    ]);

    for (const rest of residualsOf([5, 7, 9, 11], habits)) {
      expect(rest).toBeCloseTo(0, 9);
    }
  });

  it("leaves out a direction that repeats another", () => {
    expect(
      independentDirections([
        [1, 1, 1],
        [2, 2, 2],
        [1, 0, 0],
      ]),
    ).toHaveLength(2);
  });
});

describe("cosineOf", () => {
  it("goes from 1 for the same shape to -1 for the opposite one", () => {
    expect(cosineOf([1, -1], [2, -2])).toBeCloseTo(1);
    expect(cosineOf([1, -1], [-3, 3])).toBeCloseTo(-1);
    expect(cosineOf([1, -1], [0, 0])).toBe(0);
  });
});

describe("resemblanceAfter", () => {
  it("compares each day with the one so many days later, over missing days", () => {
    expect(resemblanceAfter([1, -1, 1, -1], [0, 1, 2, 3], 1)).toBe(-0.75);
    expect(resemblanceAfter([1, 1], [0, 5], 1)).toBe(0);
    expect(resemblanceAfter([1, 1], [0, 5], 5)).toBe(0.5);
  });
});
