import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { computeStreak } from "./streak.js";

function date(text: string): CalendarDate {
  const result = parseCalendarDate(text);
  if (!result.ok) {
    throw new Error(`${text} is not a date`);
  }
  return result.value;
}

function streak(logged: readonly string[], today: string) {
  return computeStreak(logged.map(date), date(today));
}

const TODAY = "2026-11-11";

describe("computeStreak", () => {
  it("is nothing without a single logged day", () => {
    expect(streak([], TODAY)).toEqual({ current: 0, longest: 0 });
  });

  it("counts the days up to today when today is logged", () => {
    expect(streak(["2026-11-09", "2026-11-10", "2026-11-11"], TODAY)).toEqual({
      current: 3,
      longest: 3,
    });
  });

  it("counts the days up to yesterday when today is not logged yet", () => {
    expect(streak(["2026-11-09", "2026-11-10"], TODAY)).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it("is nothing when neither today nor yesterday is logged", () => {
    expect(streak(["2026-11-08", "2026-11-09"], TODAY)).toEqual({
      current: 0,
      longest: 2,
    });
  });

  it("counts a single day logged today", () => {
    expect(streak([TODAY], TODAY)).toEqual({ current: 1, longest: 1 });
  });

  it("counts a single day logged yesterday", () => {
    expect(streak(["2026-11-10"], TODAY)).toEqual({ current: 1, longest: 1 });
  });

  it("stops the current streak at the first missing day", () => {
    expect(
      streak(
        ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-10", "2026-11-11"],
        TODAY,
      ),
    ).toEqual({ current: 2, longest: 3 });
  });

  it("finds the longest streak anywhere in the history", () => {
    expect(
      streak(
        [
          "2026-01-01",
          "2026-01-02",
          "2026-01-03",
          "2026-01-04",
          "2026-06-01",
          "2026-11-11",
        ],
        TODAY,
      ),
    ).toEqual({ current: 1, longest: 4 });
  });

  it("crosses the end of a month and of a year", () => {
    expect(
      streak(["2026-02-27", "2026-02-28", "2026-03-01"], "2026-03-01"),
    ).toEqual({ current: 3, longest: 3 });
    expect(streak(["2025-12-31", "2026-01-01"], "2026-01-01")).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it("crosses 29 February of a leap year", () => {
    expect(
      streak(["2024-02-28", "2024-02-29", "2024-03-01"], "2024-03-01"),
    ).toEqual({ current: 3, longest: 3 });
  });

  it("does not count a day twice", () => {
    expect(streak([TODAY, TODAY, "2026-11-10"], TODAY)).toEqual({
      current: 2,
      longest: 2,
    });
  });

  it("reads the dates in any order", () => {
    expect(streak(["2026-11-11", "2026-11-09", "2026-11-10"], TODAY)).toEqual({
      current: 3,
      longest: 3,
    });
  });

  it("ignores days logged after today", () => {
    expect(streak(["2026-11-12", "2026-11-13"], TODAY)).toEqual({
      current: 0,
      longest: 2,
    });
  });
});
