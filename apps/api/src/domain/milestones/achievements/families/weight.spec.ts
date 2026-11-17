import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { soberDay, weighedDay } from "../../../../../test/score-days.js";
import { EMPTY_GOALS, type Goals } from "../../../goals/goals.js";

const HISTORY = historyWith({
  days: [
    weighedDay(daysAgo(30), 104),
    weighedDay(daysAgo(20), 101.5),
    soberDay(daysAgo(19)),
    weighedDay(daysAgo(10), 102),
    weighedDay(daysAgo(9), 100),
    weighedDay(daysAgo(8), 99.4),
    weighedDay(daysAgo(6), 99.9),
  ],
  goals: { ...EMPTY_GOALS, targetWeightKg: 99.5 },
});

const PLAN: Goals = {
  ...EMPTY_GOALS,
  planStartDate: daysAgo(10),
  planStartWeightKg: 102,
  targetWeightKg: 80,
  targetWeightDate: daysAgo(-355),
};

describe("kilograms-lost", () => {
  it("is the most kilograms lost since the first weigh-in", () => {
    expect(pointsOf("kilograms-lost", HISTORY)).toEqual([
      ["2026-10-28", 2.5],
      ["2026-11-08", 4],
      ["2026-11-09", 4.6],
    ]);
  });

  it("is empty without a weigh-in", () => {
    expect(pointsOf("kilograms-lost", historyWith())).toEqual([]);
  });
});

describe("weigh-ins", () => {
  it("counts the days with a weight", () => {
    expect(pointsOf("weigh-ins", HISTORY).at(-1)).toEqual(["2026-11-11", 6]);
  });

  it("counts the weigh-ins strictly under a weight", () => {
    expect(pointsOf("weigh-ins", HISTORY, { belowKg: 100 })).toEqual([
      ["2026-11-09", 1],
      ["2026-11-11", 2],
    ]);
  });

  it("counts the weigh-ins at the target of the plan", () => {
    expect(pointsOf("weigh-ins", HISTORY, { atTarget: true })).toEqual([
      ["2026-11-09", 1],
    ]);
    expect(
      pointsOf(
        "weigh-ins",
        { ...HISTORY, goals: EMPTY_GOALS },
        { atTarget: true },
      ),
    ).toEqual([]);
  });
});

describe("weigh-ins-in-a-row", () => {
  it("is the longest run of consecutive days weighed", () => {
    expect(pointsOf("weigh-ins-in-a-row", HISTORY)).toEqual([
      ["2026-10-18", 1],
      ["2026-11-08", 2],
      ["2026-11-09", 3],
    ]);
  });

  it("is the longest run of weigh-ins on the plan, those before its start left out", () => {
    const history = historyWith({
      days: [
        weighedDay(daysAgo(12), 102),
        weighedDay(daysAgo(10), 102),
        weighedDay(daysAgo(7), 101.8),
        weighedDay(daysAgo(5), 104),
        weighedDay(daysAgo(3), 101.5),
      ],
      goals: PLAN,
    });

    expect(pointsOf("weigh-ins-in-a-row", history, { onPlan: true })).toEqual([
      ["2026-11-07", 1],
      ["2026-11-10", 2],
    ]);
  });

  it("is empty on plan without a plan", () => {
    expect(pointsOf("weigh-ins-in-a-row", HISTORY, { onPlan: true })).toEqual(
      [],
    );
  });
});
