import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { formatIsoWeek } from "../calendar/iso-week.js";
import {
  scoreChangeReference,
  scoreWeekCount,
  scoreWeekDates,
} from "./score-history.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);

function weeks(from: CalendarDate, to: CalendarDate) {
  return scoreWeekDates(from, to).map(({ week, date }) => [
    formatIsoWeek(week),
    formatCalendarDate(date),
  ]);
}

describe("scoreWeekDates", () => {
  it("gives one date per ISO week, its Sunday, and the end date for the last week", () => {
    expect(weeks(unsafeCalendarDate(2026, 10, 28), FRIDAY)).toEqual([
      ["2026-W44", "2026-11-01"],
      ["2026-W45", "2026-11-08"],
      ["2026-W46", "2026-11-13"],
    ]);
  });

  it("uses the Sunday when the range ends on it", () => {
    expect(
      weeks(unsafeCalendarDate(2026, 11, 9), unsafeCalendarDate(2026, 11, 15)),
    ).toEqual([["2026-W46", "2026-11-15"]]);
  });

  it("gives a single week for a single day", () => {
    expect(weeks(FRIDAY, FRIDAY)).toEqual([["2026-W46", "2026-11-13"]]);
  });

  it("crosses the new year with the ISO week numbers", () => {
    expect(
      weeks(unsafeCalendarDate(2026, 12, 28), unsafeCalendarDate(2027, 1, 6)),
    ).toEqual([
      ["2026-W53", "2027-01-03"],
      ["2027-W01", "2027-01-06"],
    ]);
  });
});

describe("scoreWeekCount", () => {
  it("counts the ISO weeks the range touches", () => {
    expect(scoreWeekCount(FRIDAY, FRIDAY)).toBe(1);
    expect(scoreWeekCount(unsafeCalendarDate(2026, 11, 8), FRIDAY)).toBe(2);
    expect(scoreWeekCount(unsafeCalendarDate(2025, 11, 14), FRIDAY)).toBe(53);
  });
});

describe("scoreChangeReference", () => {
  it("is the day 30 days earlier", () => {
    expect(formatCalendarDate(scoreChangeReference(FRIDAY))).toBe("2026-10-14");
  });
});
