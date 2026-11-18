import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  historyWorkout,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import {
  CURL,
  ELEVATED_PUSH_UP,
  PLANK,
  PUSH_UP,
  SQUAT,
  holdSet,
  repsSet,
  setsOf,
} from "../../../../../test/gym-records.js";

const HISTORY = historyWith({
  workouts: [
    historyWorkout(1, daysAgo(8), [
      ...setsOf(3, repsSet(PUSH_UP, 10)),
      holdSet(PLANK, 45),
    ]),
    historyWorkout(2, daysAgo(6), setsOf(2, repsSet(SQUAT, 20))),
    historyWorkout(3, daysAgo(6), [repsSet(CURL, 10, 8)]),
    historyWorkout(4, daysAgo(2), [
      repsSet(PUSH_UP, 14),
      holdSet(PLANK, 60),
      repsSet(CURL, 10, 10),
      repsSet(CURL, 5, 10),
    ]),
    historyWorkout(5, daysAgo(1), [repsSet(PUSH_UP, 30)]),
  ],
});

describe("gym-sessions", () => {
  it("counts the days with at least three sets, workouts of a day together", () => {
    expect(pointsOf("gym-sessions", HISTORY)).toEqual([
      ["2026-11-09", 1],
      ["2026-11-11", 2],
      ["2026-11-15", 3],
    ]);
  });

  it("counts the sessions on a holiday or in a span of the year", () => {
    expect(pointsOf("gym-sessions", HISTORY, { holiday: "any" })).toEqual([
      ["2026-11-11", 1],
    ]);
    expect(
      pointsOf("gym-sessions", HISTORY, {
        monthDay: "01-01",
        untilMonthDay: "01-07",
      }),
    ).toEqual([]);
  });
});

describe("load-lifted", () => {
  it("adds repetitions times weight, both sides counted", () => {
    expect(pointsOf("load-lifted", HISTORY)).toEqual([
      ["2026-11-11", 160],
      ["2026-11-15", 360],
      ["2026-11-15", 460],
    ]);
  });

  it("is the most lifted in one day", () => {
    expect(pointsOf("load-lifted", HISTORY, { inOneSession: true })).toEqual([
      ["2026-11-11", 160],
      ["2026-11-15", 200],
      ["2026-11-15", 300],
    ]);
  });
});

describe("repetitions", () => {
  it("adds the repetitions of every exercise, holds left out", () => {
    expect(pointsOf("repetitions", HISTORY).at(-1)).toEqual([
      "2026-11-16",
      164,
    ]);
  });

  it("adds the repetitions of one exercise", () => {
    expect(pointsOf("repetitions", HISTORY, { exercise: "pushUp" })).toEqual([
      ["2026-11-09", 10],
      ["2026-11-09", 20],
      ["2026-11-09", 30],
      ["2026-11-15", 44],
      ["2026-11-16", 74],
    ]);
  });
});

describe("best-set", () => {
  it("adds the repetitions of several exercises given as a list", () => {
    const history = historyWith({
      workouts: [
        historyWorkout(1, daysAgo(3), [
          repsSet(PUSH_UP, 12),
          repsSet(ELEVATED_PUSH_UP, 8),
          repsSet(SQUAT, 20),
        ]),
        historyWorkout(2, daysAgo(1), [repsSet(ELEVATED_PUSH_UP, 15)]),
      ],
    });
    const both = { exercises: ["pushUp", "elevatedPushUp"] };

    expect(pointsOf("repetitions", history, both)).toEqual([
      ["2026-11-14", 12],
      ["2026-11-14", 20],
      ["2026-11-16", 35],
    ]);
    expect(
      pointsOf("best-set", history, { ...both, measure: "repetitions" }),
    ).toEqual([
      ["2026-11-14", 12],
      ["2026-11-16", 15],
    ]);
  });

  it("is the best set of an exercise in repetitions", () => {
    expect(
      pointsOf("best-set", HISTORY, {
        exercise: "pushUp",
        measure: "repetitions",
      }),
    ).toEqual([
      ["2026-11-09", 10],
      ["2026-11-15", 14],
      ["2026-11-16", 30],
    ]);
  });

  it("is the longest hold of an exercise in seconds", () => {
    expect(
      pointsOf("best-set", HISTORY, { exercise: "plank", measure: "seconds" }),
    ).toEqual([
      ["2026-11-09", 45],
      ["2026-11-15", 60],
    ]);
  });
});
