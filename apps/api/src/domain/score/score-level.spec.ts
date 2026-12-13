import { describe, expect, it } from "vitest";
import {
  HIGHEST_LEVEL,
  LEVEL_POINTS,
  levelOf,
  nextLevelOf,
  scoreLevel,
} from "./score-level.js";

describe("the level of the evolution score", () => {
  it("counts one level per 100 points, from 0 to 10", () => {
    expect(LEVEL_POINTS).toBe(100);
    expect(HIGHEST_LEVEL).toBe(10);
  });

  it.each([
    [0, 0],
    [99, 0],
    [100, 1],
    [799, 7],
    [800, 8],
    [824, 8],
    [999, 9],
    [1000, 10],
  ])("gives %i points the level %i", (points, level) => {
    expect(levelOf(points)).toBe(level);
  });

  it("stays between 0 and 10 outside the range of the score", () => {
    expect(levelOf(-5)).toBe(0);
    expect(levelOf(1200)).toBe(10);
  });

  it.each([
    [0, { level: 1, points: 100 }],
    [99, { level: 1, points: 1 }],
    [100, { level: 2, points: 100 }],
    [800, { level: 9, points: 100 }],
    [824, { level: 9, points: 76 }],
    [999, { level: 10, points: 1 }],
  ])(
    "from %i points, gives the next level and the points to it",
    (points, next) => {
      expect(nextLevelOf(points)).toEqual(next);
    },
  );

  it("has no next level at 1000 points", () => {
    expect(nextLevelOf(1000)).toBeNull();
  });

  it("gives the level now, the level of the earlier score and the next level", () => {
    expect(scoreLevel(824, 637)).toEqual({
      current: 8,
      earlier: 6,
      next: { level: 9, points: 76 },
    });
    expect(scoreLevel(1000, 1000)).toEqual({
      current: 10,
      earlier: 10,
      next: null,
    });
    expect(scoreLevel(0, 120)).toEqual({
      current: 0,
      earlier: 1,
      next: { level: 1, points: 100 },
    });
  });
});
