import { describe, expect, it } from "vitest";
import {
  scoreLayoutOf,
  stripColumnsOf,
  studioTodaySpanAt,
  type ScoreLimits,
} from "./studio-today-layout";

const LIMITS: ScoreLimits = {
  ringsLeast: 180,
  ringsMost: 380,
  pillarRowsWidth: 260,
  pillarRowsHeight: 108,
  columnGap: 48,
  sectionGap: 20,
};

describe("studioTodaySpanAt", () => {
  it("splits Today in two halves from 1120 px, one column below", () => {
    expect(studioTodaySpanAt(1624, { atlasSplit: 1120 })).toBe("split");
    expect(studioTodaySpanAt(1120, { atlasSplit: 1120 })).toBe("split");
    expect(studioTodaySpanAt(1119, { atlasSplit: 1120 })).toBe("single");
    expect(studioTodaySpanAt(0, { atlasSplit: 1120 })).toBe("split");
  });
});

describe("scoreLayoutOf", () => {
  it("puts the rows beside the rings when the half is wide, the rings as large as allowed", () => {
    expect(scoreLayoutOf({ width: 788, height: 600 }, LIMITS, true)).toEqual({
      arrangement: "beside",
      ring: 380,
    });
  });

  it("puts the rows under the rings when that gives larger rings", () => {
    expect(scoreLayoutOf({ width: 556, height: 560 }, LIMITS, true)).toEqual({
      arrangement: "under",
      ring: 380,
    });
  });

  it("keeps the rings within the height of the half", () => {
    expect(scoreLayoutOf({ width: 900, height: 300 }, LIMITS, true)).toEqual({
      arrangement: "beside",
      ring: 300,
    });
  });

  it("fills the width of a phone, rows under", () => {
    expect(scoreLayoutOf({ width: 358, height: 900 }, LIMITS, false)).toEqual({
      arrangement: "under",
      ring: 358,
    });
  });

  it("draws the least rings before the zone is measured", () => {
    expect(scoreLayoutOf({ width: 0, height: 0 }, LIMITS, true)).toEqual({
      arrangement: "beside",
      ring: 180,
    });
  });
});

describe("stripColumnsOf", () => {
  it("puts every cell in one row beside the halves, five a row in one column, two on a phone", () => {
    expect(stripColumnsOf("split", false, 10)).toBe(10);
    expect(stripColumnsOf("split", false, 9)).toBe(9);
    expect(stripColumnsOf("single", false, 10)).toBe(5);
    expect(stripColumnsOf("single", true, 10)).toBe(2);
  });
});
