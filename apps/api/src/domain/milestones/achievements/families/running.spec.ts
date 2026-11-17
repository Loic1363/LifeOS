import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { testActivity } from "../../../../../test/garmin-records.js";
import { localDateTimeOf } from "../../../garmin/local-date-time.js";

const HISTORY = historyWith({
  activities: [
    testActivity(1, daysAgo(20), { distanceM: 5000, elevationGainM: 40 }),
    testActivity(2, daysAgo(8), { distanceM: 12000, elevationGainM: 110 }),
    testActivity(3, daysAgo(6), {
      distanceM: 8000,
      elevationGainM: null,
      startLocal: localDateTimeOf(daysAgo(6), 7, 15),
    }),
    testActivity(4, daysAgo(2), { distanceM: 10000, elevationGainM: 60 }),
    testActivity(5, daysAgo(1), { distanceM: 30000, typeKey: "cycling" }),
  ],
});

describe("running-distance", () => {
  it("adds the kilometres of the runs, other activities left out", () => {
    expect(pointsOf("running-distance", HISTORY)).toEqual([
      ["2026-10-28", 5],
      ["2026-11-09", 17],
      ["2026-11-11", 25],
      ["2026-11-15", 35],
    ]);
  });
});

describe("longest-run", () => {
  it("is the longest run so far", () => {
    expect(pointsOf("longest-run", HISTORY)).toEqual([
      ["2026-10-28", 5],
      ["2026-11-09", 12],
    ]);
  });
});

describe("runs", () => {
  it("counts the runs", () => {
    expect(pointsOf("runs", HISTORY).at(-1)).toEqual(["2026-11-15", 4]);
  });

  it("counts the runs of a minimum distance", () => {
    expect(pointsOf("runs", HISTORY, { minKm: 10 })).toEqual([
      ["2026-11-09", 1],
      ["2026-11-15", 2],
    ]);
  });

  it("counts the runs started before an hour", () => {
    expect(pointsOf("runs", HISTORY, { beforeHour: 8 })).toEqual([
      ["2026-11-11", 1],
    ]);
  });

  it("counts the runs on a Belgian holiday, any or one", () => {
    expect(pointsOf("runs", HISTORY, { holiday: "any" })).toEqual([
      ["2026-11-11", 1],
    ]);
    expect(pointsOf("runs", HISTORY, { holiday: "armistice-day" })).toEqual([
      ["2026-11-11", 1],
    ]);
    expect(pointsOf("runs", HISTORY, { holiday: "christmas-day" })).toEqual([]);
  });
});

describe("running-best-period", () => {
  it("is the most kilometres in one week", () => {
    expect(
      pointsOf("running-best-period", HISTORY, {
        period: "week",
        measure: "km",
      }),
    ).toEqual([
      ["2026-10-28", 5],
      ["2026-11-09", 12],
      ["2026-11-11", 20],
      ["2026-11-15", 30],
    ]);
  });

  it("is the most kilometres in one calendar month", () => {
    expect(
      pointsOf("running-best-period", HISTORY, {
        period: "month",
        measure: "km",
      }).at(-1),
    ).toEqual(["2026-11-15", 30]);
  });

  it("is the most runs in one week", () => {
    expect(
      pointsOf("running-best-period", HISTORY, {
        period: "week",
        measure: "runs",
      }),
    ).toEqual([
      ["2026-10-28", 1],
      ["2026-11-11", 2],
      ["2026-11-15", 3],
    ]);
  });
});

describe("running-climb", () => {
  it("adds the metres climbed", () => {
    expect(pointsOf("running-climb", HISTORY)).toEqual([
      ["2026-10-28", 40],
      ["2026-11-09", 150],
      ["2026-11-15", 210],
    ]);
  });
});
