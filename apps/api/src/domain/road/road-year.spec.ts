import { describe, expect, it } from "vitest";
import { type RoadYearStats, yearDistanceMeters } from "./road-year.js";

const STATS: readonly RoadYearStats[] = [
  {
    year: 2026,
    distanceKm: 9_999,
    monthKm: [810, 790, 845, 802, 900, 870, 640, 700, 915, 880, 860, 120],
  },
  {
    year: 2025,
    distanceKm: 10_412,
    monthKm: [870, 850, 860, 870, 880, 860, 870, 860, 870, 880, 860, 882],
  },
];

describe("the distance of a year", () => {
  it("adds Dawarich's months before the current one to the month LifeOS computed", () => {
    expect(
      yearDistanceMeters({
        year: 2026,
        currentMonth: { year: 2026, month: 12 },
        currentMonthMeters: 412_345,
        stats: STATS,
      }),
    ).toBe(9_012_000 + 412_345);
  });

  it("is the computed month alone in January", () => {
    expect(
      yearDistanceMeters({
        year: 2027,
        currentMonth: { year: 2027, month: 1 },
        currentMonthMeters: 51_200,
        stats: STATS,
      }),
    ).toBe(51_200);
  });

  it("comes from Dawarich's statistics alone for a past year", () => {
    expect(
      yearDistanceMeters({
        year: 2025,
        currentMonth: { year: 2026, month: 12 },
        currentMonthMeters: 412_345,
        stats: STATS,
      }),
    ).toBe(10_412_000);
    expect(
      yearDistanceMeters({
        year: 2019,
        currentMonth: { year: 2026, month: 12 },
        currentMonthMeters: 412_345,
        stats: STATS,
      }),
    ).toBe(0);
  });
});
