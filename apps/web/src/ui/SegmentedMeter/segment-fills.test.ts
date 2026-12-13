import { describe, expect, it } from "vitest";
import { segmentFills } from "./segment-fills";

describe("the fill of each segment", () => {
  it("fills one segment per 100 points of 1000, the current one in part", () => {
    expect(segmentFills(824, 1000, 10)).toEqual([
      1, 1, 1, 1, 1, 1, 1, 1, 0.24, 0,
    ]);
  });

  it("fills nothing at 0 and everything at the maximum", () => {
    expect(segmentFills(0, 1000, 10)).toEqual(Array(10).fill(0));
    expect(segmentFills(1000, 1000, 10)).toEqual(Array(10).fill(1));
  });

  it("fills a segment completely at a boundary and leaves the next empty", () => {
    expect(segmentFills(800, 1000, 10).slice(7)).toEqual([1, 0, 0]);
    expect(segmentFills(99, 1000, 10).slice(0, 2)).toEqual([0.99, 0]);
  });

  it("keeps the value between 0 and the maximum", () => {
    expect(segmentFills(-40, 1000, 10)).toEqual(Array(10).fill(0));
    expect(segmentFills(1200, 1000, 10)).toEqual(Array(10).fill(1));
  });

  it("has no segment without a maximum or a count", () => {
    expect(segmentFills(500, 0, 10)).toEqual([]);
    expect(segmentFills(500, 1000, 0)).toEqual([]);
  });
});
