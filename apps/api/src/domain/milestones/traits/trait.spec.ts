import { describe, expect, it } from "vitest";
import {
  NO_DATA,
  TRAITS,
  measured,
  oneStepToward,
  stateReached,
} from "./trait.js";

describe("stateReached", () => {
  it("is the worst state under the lower threshold, the middle one from it and the best from the upper", () => {
    expect(stateReached("sleep", measured(5.9, 6, 7))).toBe(0);
    expect(stateReached("sleep", measured(6, 6, 7))).toBe(1);
    expect(stateReached("sleep", measured(6.99, 6, 7))).toBe(1);
    expect(stateReached("sleep", measured(7, 6, 7))).toBe(2);
  });

  it("has two states for learning", () => {
    expect(stateReached("learning", measured(1.5, 2, 2))).toBe(0);
    expect(stateReached("learning", measured(2, 2, 2))).toBe(1);
    expect(stateReached("learning", measured(6, 2, 2))).toBe(1);
  });

  it("is the starting state of the trait without a figure", () => {
    expect(TRAITS.map((trait) => stateReached(trait, NO_DATA))).toEqual([
      1, 1, 1, 1, 1, 0,
    ]);
  });
});

describe("oneStepToward", () => {
  it("moves one step at most", () => {
    expect(oneStepToward(0, 2)).toBe(1);
    expect(oneStepToward(2, 0)).toBe(1);
    expect(oneStepToward(1, 2)).toBe(2);
    expect(oneStepToward(1, 1)).toBe(1);
  });
});
