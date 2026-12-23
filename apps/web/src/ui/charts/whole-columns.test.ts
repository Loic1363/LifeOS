import { describe, expect, it } from "vitest";
import { newestColumns, wholeColumnsIn } from "./whole-columns";

describe("the whole columns of a width", () => {
  it("count the columns that fit with a gap between them, none after the last", () => {
    expect(wholeColumnsIn({ width: 67, column: 7, gap: 3 })).toBe(7);
    expect(wholeColumnsIn({ width: 66.9, column: 7, gap: 3 })).toBe(6);
    expect(wholeColumnsIn({ width: 7, column: 7, gap: 3 })).toBe(1);
    expect(wholeColumnsIn({ width: 271, column: 18, gap: 5 })).toBe(12);
    expect(wholeColumnsIn({ width: 40, column: 10, gap: 0 })).toBe(4);
  });

  it("are none when not one column fits, or for a width or size of nothing", () => {
    expect(wholeColumnsIn({ width: 6.99, column: 7, gap: 3 })).toBe(0);
    expect(wholeColumnsIn({ width: 0, column: 7, gap: 3 })).toBe(0);
    expect(wholeColumnsIn({ width: -20, column: 7, gap: 3 })).toBe(0);
    expect(wholeColumnsIn({ width: 100, column: 0, gap: 3 })).toBe(0);
  });

  it("leave no column partly outside the width", () => {
    for (let width = 0; width <= 200; width += 0.25) {
      const count = wholeColumnsIn({ width, column: 7, gap: 3 });
      expect(count * 7 + Math.max(0, count - 1) * 3).toBeLessThanOrEqual(width);
      expect((count + 1) * 7 + count * 3).toBeGreaterThan(width);
    }
  });
});

describe("the newest columns", () => {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];

  it("drop the oldest ones and keep the order", () => {
    expect(newestColumns(days, 3)).toEqual(["Wed", "Thu", "Fri"]);
    expect(newestColumns(days, 2.6)).toEqual(["Thu", "Fri"]);
  });

  it("keep every column when there is room for more", () => {
    expect(newestColumns(days, 5)).toEqual(days);
    expect(newestColumns(days, 40)).toEqual(days);
  });

  it("always keep the newest one, today", () => {
    expect(newestColumns(days, 0)).toEqual(["Fri"]);
    expect(newestColumns(days, -3)).toEqual(["Fri"]);
    expect(newestColumns([], 4)).toEqual([]);
  });
});
