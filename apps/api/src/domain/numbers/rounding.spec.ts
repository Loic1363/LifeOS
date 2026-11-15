import { describe, expect, it } from "vitest";
import { roundTo } from "./rounding.js";

describe("roundTo", () => {
  it("removes floating-point noise", () => {
    expect(roundTo(-0.4000000000000057, 3)).toBe(-0.4);
    expect(roundTo(3.9055500000000003, 6)).toBe(3.90555);
    expect(roundTo(777.6199999999999, 6)).toBe(777.62);
  });

  it("rounds to the nearest value with the given decimals", () => {
    expect(roundTo(1.2346, 3)).toBe(1.235);
    expect(roundTo(1.2344, 3)).toBe(1.234);
    expect(roundTo(0.10098961038961038, 6)).toBe(0.10099);
  });

  it("never returns a negative zero", () => {
    expect(Object.is(roundTo(-1.4210854715202004e-14, 3), 0)).toBe(true);
    expect(Object.is(roundTo(-0, 6), 0)).toBe(true);
  });

  it("keeps whole numbers and short decimals unchanged", () => {
    expect(roundTo(101, 3)).toBe(101);
    expect(roundTo(-0.25, 3)).toBe(-0.25);
  });
});
