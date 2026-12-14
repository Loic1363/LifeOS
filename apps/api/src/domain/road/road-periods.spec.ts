import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  contains,
  dayRange,
  datesOf,
  formatMonth,
  monthPeriod,
  overlapMilliseconds,
  periodRange,
  weekPeriodOf,
} from "./road-periods.js";

const HOUR = 3_600_000;

function hoursOf(range: { start: Date; end: Date }): number {
  return (range.end.getTime() - range.start.getTime()) / HOUR;
}

describe("the road day", () => {
  it("runs from midnight to midnight in Europe/Brussels", () => {
    const range = dayRange(unsafeCalendarDate(2026, 12, 14));

    expect(range.start.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-14T23:00:00.000Z");
  });

  it("lasts 23 hours when the clocks go forward and 25 when they go back", () => {
    expect(hoursOf(dayRange(unsafeCalendarDate(2026, 3, 29)))).toBe(23);
    expect(hoursOf(dayRange(unsafeCalendarDate(2026, 10, 25)))).toBe(25);
    expect(hoursOf(dayRange(unsafeCalendarDate(2026, 7, 1)))).toBe(24);
  });

  it("holds its start and not its end", () => {
    const range = dayRange(unsafeCalendarDate(2026, 12, 14));

    expect(contains(range, range.start)).toBe(true);
    expect(contains(range, new Date(range.end.getTime() - 1))).toBe(true);
    expect(contains(range, range.end)).toBe(false);
  });
});

describe("the periods around a day", () => {
  it("gives the ISO week from Monday to Sunday", () => {
    const week = weekPeriodOf(unsafeCalendarDate(2026, 12, 17));

    expect(datesOf(week).map(formatCalendarDate)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
  });

  it("gives every day of a month, a leap February included", () => {
    expect(datesOf(monthPeriod({ year: 2028, month: 2 }))).toHaveLength(29);
    expect(datesOf(monthPeriod({ year: 2026, month: 12 }))).toHaveLength(31);
    expect(formatMonth({ year: 2026, month: 3 })).toBe("2026-03");
  });

  it("covers a period from the start of its first day to the end of its last", () => {
    const range = periodRange(monthPeriod({ year: 2026, month: 12 }));

    expect(range.start.toISOString()).toBe("2026-11-30T23:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-31T23:00:00.000Z");
  });

  it("measures the overlap of two ranges, nothing when they only touch", () => {
    const first = {
      start: new Date("2026-12-14T10:00:00Z"),
      end: new Date("2026-12-14T12:00:00Z"),
    };

    expect(
      overlapMilliseconds(first, {
        start: new Date("2026-12-14T11:00:00Z"),
        end: new Date("2026-12-14T15:00:00Z"),
      }),
    ).toBe(HOUR);
    expect(
      overlapMilliseconds(first, {
        start: first.end,
        end: new Date("2026-12-14T13:00:00Z"),
      }),
    ).toBe(0);
  });
});
