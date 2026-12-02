import { describe, expect, it } from "vitest";
import { BEST_SLEEP_NIGHTS, recordsResponseSchema } from "./records.js";

const NO_RECORDS = {
  longestRun: null,
  bestSleep: null,
  longestStreak: null,
  lowestWeight: null,
  mostSteps: null,
  bestRunningWeek: null,
  mostGymSessions: null,
};

describe("recordsResponseSchema", () => {
  it("accepts an answer without any record", () => {
    expect(recordsResponseSchema.parse(NO_RECORDS)).toEqual(NO_RECORDS);
  });

  it("accepts every record", () => {
    const records = {
      longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 10240.5 },
      bestSleep: { date: "2026-11-03", score: 91 },
      longestStreak: { days: 39 },
      lowestWeight: { date: "2026-11-12", weightKg: 99.4 },
      mostSteps: { date: "2026-08-05", steps: 22014 },
      bestRunningWeek: { date: "2026-11-05", distanceM: 15123.5 },
      mostGymSessions: { date: "2026-10-23", sessions: 3 },
    };

    expect(recordsResponseSchema.parse(records)).toEqual(records);
  });

  it("refuses a run without distance, a score above 100 and an empty streak", () => {
    expect(
      recordsResponseSchema.safeParse({
        ...NO_RECORDS,
        longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 0 },
      }).success,
    ).toBe(false);
    expect(
      recordsResponseSchema.safeParse({
        ...NO_RECORDS,
        bestSleep: { date: "2026-11-03", score: 101 },
      }).success,
    ).toBe(false);
    expect(
      recordsResponseSchema.safeParse({
        ...NO_RECORDS,
        longestStreak: { days: 0 },
      }).success,
    ).toBe(false);
  });

  it("refuses a weight outside the logged range, a day without steps, a week without distance and a week without a session", () => {
    for (const refused of [
      { lowestWeight: { date: "2026-11-12", weightKg: 0 } },
      { mostSteps: { date: "2026-08-05", steps: 0 } },
      { mostSteps: { date: "2026-08-05", steps: 1.5 } },
      { bestRunningWeek: { date: "2026-11-05", distanceM: 0 } },
      { mostGymSessions: { date: "2026-10-23", sessions: 0 } },
      {
        mostGymSessions: { date: "2026-10-23", sessions: 2, week: "2026-W43" },
      },
    ]) {
      expect(
        recordsResponseSchema.safeParse({ ...NO_RECORDS, ...refused }).success,
      ).toBe(false);
    }
  });

  it("refuses a field it does not know", () => {
    expect(
      recordsResponseSchema.safeParse({ ...NO_RECORDS, fastestRun: null })
        .success,
    ).toBe(false);
  });

  it("looks for the best sleep over 30 nights", () => {
    expect(BEST_SLEEP_NIGHTS).toBe(30);
  });
});
