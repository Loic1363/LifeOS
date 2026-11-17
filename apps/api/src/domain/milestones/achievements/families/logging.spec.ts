import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { soberDay, weighedDay } from "../../../../../test/score-days.js";
import { emptyDayLog } from "../../../day/day-log.js";

const HISTORY = historyWith({
  days: [
    soberDay(daysAgo(6)),
    { ...soberDay(daysAgo(5)), energy: 3, memo: "A good day" },
    emptyDayLog(daysAgo(4)),
    weighedDay(daysAgo(3), 101),
    { ...emptyDayLog(daysAgo(2)), memo: "Tired" },
    soberDay(daysAgo(1)),
  ],
  scores: [
    { date: daysAgo(5), score: 612, xp: 61 },
    { date: daysAgo(4), score: 598, xp: 59 },
    { date: daysAgo(3), score: 640, xp: 64 },
  ],
});

describe("days-logged", () => {
  it("counts the days with something logged", () => {
    expect(pointsOf("days-logged", HISTORY).at(-1)).toEqual(["2026-11-16", 5]);
  });

  it("counts the days with a memo, with mood and energy, or with a weight", () => {
    expect(pointsOf("days-logged", HISTORY, { with: "memo" })).toEqual([
      ["2026-11-12", 1],
      ["2026-11-15", 2],
    ]);
    expect(pointsOf("days-logged", HISTORY, { with: "mood" })).toEqual([
      ["2026-11-12", 1],
    ]);
    expect(pointsOf("days-logged", HISTORY, { with: "weight" })).toEqual([
      ["2026-11-14", 1],
    ]);
  });
});

describe("days-logged-in-a-row", () => {
  it("is the longest run of consecutive logged days", () => {
    expect(pointsOf("days-logged-in-a-row", HISTORY)).toEqual([
      ["2026-11-11", 1],
      ["2026-11-12", 2],
      ["2026-11-16", 3],
    ]);
  });
});

describe("best-evolution-score", () => {
  it("is the best score of a frozen day so far", () => {
    expect(pointsOf("best-evolution-score", HISTORY)).toEqual([
      ["2026-11-12", 612],
      ["2026-11-14", 640],
    ]);
  });
});
