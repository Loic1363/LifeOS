import { describe, expect, it } from "vitest";
import { keptBars } from "./MiniBars";

const BARS = ["a", "b", "c", "d", "e"];

describe("keptBars", () => {
  it("keeps the newest whole columns by default, the last one always", () => {
    expect(keptBars(BARS, 3, "newest")).toEqual(["c", "d", "e"]);
    expect(keptBars(BARS, 9, "newest")).toEqual(BARS);
  });

  it("keeps the first columns when the highest come first", () => {
    expect(keptBars(BARS, 2, "first")).toEqual(["a", "b"]);
  });

  it("keeps nothing without room for one column", () => {
    expect(keptBars(BARS, 0, "newest")).toEqual([]);
    expect(keptBars(BARS, 0, "first")).toEqual([]);
  });
});
