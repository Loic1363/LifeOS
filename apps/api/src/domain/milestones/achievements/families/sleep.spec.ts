import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { testSleep } from "../../../../../test/garmin-records.js";

const HOUR = 3600;

const HISTORY = historyWith({
  sleeps: [
    testSleep(daysAgo(6), {
      totalSeconds: 7 * HOUR,
      score: 78,
      deepSeconds: 5400,
    }),
    testSleep(daysAgo(5), {
      totalSeconds: 8 * HOUR,
      score: 91,
      deepSeconds: 6000,
    }),
    testSleep(daysAgo(4), {
      totalSeconds: 6.5 * HOUR,
      score: 70,
      deepSeconds: 3000,
    }),
    testSleep(daysAgo(3), {
      totalSeconds: 7.5 * HOUR,
      score: 85,
      deepSeconds: null,
    }),
    testSleep(daysAgo(2), {
      totalSeconds: 13 * HOUR,
      score: 60,
      deepSeconds: 5400,
    }),
    testSleep(daysAgo(1), {
      totalSeconds: null,
      score: null,
      deepSeconds: null,
    }),
  ],
});

describe("nights", () => {
  it("counts the nights of a minimum duration, implausible ones left out", () => {
    expect(pointsOf("nights", HISTORY, { minHours: 7 })).toEqual([
      ["2026-11-11", 1],
      ["2026-11-12", 2],
      ["2026-11-14", 3],
    ]);
    expect(pointsOf("nights", HISTORY, { minHours: 8 })).toEqual([
      ["2026-11-12", 1],
    ]);
  });

  it("counts the nights of a minimum score", () => {
    expect(pointsOf("nights", HISTORY, { minScore: 80 })).toEqual([
      ["2026-11-12", 1],
      ["2026-11-14", 2],
    ]);
  });

  it("counts the nights that hold a figure without a parameter", () => {
    expect(pointsOf("nights", HISTORY).at(-1)).toEqual(["2026-11-15", 5]);
  });
});

describe("nights-in-a-row", () => {
  it("is the longest run of consecutive nights meeting the minimum", () => {
    expect(pointsOf("nights-in-a-row", HISTORY, { minHours: 7 })).toEqual([
      ["2026-11-11", 1],
      ["2026-11-12", 2],
    ]);
  });
});

describe("best-sleep-score", () => {
  it("is the best score so far", () => {
    expect(pointsOf("best-sleep-score", HISTORY)).toEqual([
      ["2026-11-11", 78],
      ["2026-11-12", 91],
    ]);
  });
});

describe("deep-sleep", () => {
  it("counts the nights with 90 minutes of deep sleep, or the minutes of the file", () => {
    expect(pointsOf("deep-sleep", HISTORY)).toEqual([
      ["2026-11-11", 1],
      ["2026-11-12", 2],
      ["2026-11-15", 3],
    ]);
    expect(pointsOf("deep-sleep", HISTORY, { minMinutes: 100 })).toEqual([
      ["2026-11-12", 1],
    ]);
  });
});
