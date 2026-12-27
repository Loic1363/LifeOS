import { describe, expect, it } from "vitest";
import { bestInWeeks, limitStandingOf } from "./drinks-weeks";

describe("the best of the latest weeks", () => {
  it("counts the weeks the current one beats, and names a best only from three weeks", () => {
    expect(bestInWeeks([5, 1, 2, 3])).toBe(3);
    expect(bestInWeeks([1, 1, 2, 3])).toBe(4);
    expect(bestInWeeks([1, 3])).toBeNull();
    expect(bestInWeeks([1, 3, 3])).toBeNull();
    expect(bestInWeeks([])).toBeNull();
  });
});

describe("the standing against the weekly limit", () => {
  it("is under, at or over the limit, and nothing without one", () => {
    expect(limitStandingOf(5, 7)).toEqual({ kind: "under", left: 2 });
    expect(limitStandingOf(5, 5)).toEqual({ kind: "at" });
    expect(limitStandingOf(5, 4)).toEqual({ kind: "over", over: 1 });
    expect(limitStandingOf(5, null)).toEqual({ kind: "none" });
    expect(limitStandingOf(0, 0)).toEqual({ kind: "at" });
  });
});
