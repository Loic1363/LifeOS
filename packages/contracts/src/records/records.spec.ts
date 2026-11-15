import { describe, expect, it } from "vitest";
import { BEST_SLEEP_NIGHTS, recordsResponseSchema } from "./records.js";

const NO_RECORDS = { longestRun: null, bestSleep: null, longestStreak: null };

describe("recordsResponseSchema", () => {
  it("accepts an answer without any record", () => {
    expect(recordsResponseSchema.parse(NO_RECORDS)).toEqual(NO_RECORDS);
  });

  it("accepts the three records", () => {
    const records = {
      longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 10240.5 },
      bestSleep: { date: "2026-11-03", score: 91 },
      longestStreak: { days: 39 },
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
