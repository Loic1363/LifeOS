import { describe, expect, it } from "vitest";
import { keptBars, miniBarMarkOf } from "./MiniBars";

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

describe("miniBarMarkOf", () => {
  it("colours a bar by its role, step two of the area or the neutral grey", () => {
    expect(
      miniBarMarkOf({ strong: false, role: "accent" }, false, "area"),
    ).toBe("area-two");
    expect(
      miniBarMarkOf({ strong: true, role: "neutral" }, false, "area"),
    ).toBe("neutral");
    expect(miniBarMarkOf({ strong: true, role: "accent" }, true, "area")).toBe(
      "zero",
    );
  });

  it("keeps the strong and regular steps of each tone for a bar without a role", () => {
    expect(miniBarMarkOf({ strong: true }, false, "area")).toBe("area-four");
    expect(miniBarMarkOf({ strong: false }, false, "area")).toBe("area-two");
    expect(miniBarMarkOf({ strong: true }, false, "social")).toBe(
      "social-four",
    );
    expect(miniBarMarkOf({ strong: false }, false, "social")).toBe(
      "social-three",
    );
    expect(miniBarMarkOf({ strong: false }, true, "social")).toBe("zero");
  });
});
