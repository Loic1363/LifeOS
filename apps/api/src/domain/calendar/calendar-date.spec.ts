import { describe, expect, it } from "vitest";
import {
  addDays,
  calendarDateRange,
  calendarDatesEqual,
  compareCalendarDates,
  dayOfYear,
  daysBetween,
  daysInMonth,
  formatCalendarDate,
  isLeapYear,
  nextDay,
  parseCalendarDate,
  previousDay,
  unsafeCalendarDate,
} from "./calendar-date.js";

function parsed(text: string) {
  const result = parseCalendarDate(text, ["date"]);
  if (!result.ok) {
    throw new Error(`${text} was refused: ${result.issues[0]?.message ?? ""}`);
  }
  return result.value;
}

describe("parseCalendarDate", () => {
  it("reads a well-formed date", () => {
    expect(parsed("2026-11-11")).toEqual({ year: 2026, month: 11, day: 11 });
  });

  it.each([
    "2026-11-1",
    "26-11-11",
    "2026/11/11",
    "2026-11-11T00:00:00Z",
    "",
    "today",
  ])("refuses the malformed date %s", (text) => {
    const result = parseCalendarDate(text, ["date"]);

    expect(result).toEqual({
      ok: false,
      issues: [
        {
          path: ["date"],
          message: "must be a calendar date in YYYY-MM-DD format",
        },
      ],
    });
  });

  it.each([
    "2026-02-30",
    "2026-13-01",
    "2026-00-10",
    "2026-01-00",
    "0000-01-01",
  ])("refuses the impossible date %s", (text) => {
    const result = parseCalendarDate(text, ["date"]);

    expect(result).toEqual({
      ok: false,
      issues: [
        { path: ["date"], message: "must be an existing calendar date" },
      ],
    });
  });

  it("accepts 29 February of a leap year and refuses it otherwise", () => {
    expect(parsed("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseCalendarDate("2026-02-29").ok).toBe(false);
    expect(parseCalendarDate("1900-02-29").ok).toBe(false);
    expect(parseCalendarDate("2000-02-29").ok).toBe(true);
  });
});

describe("isLeapYear and daysInMonth", () => {
  it.each([
    [2024, true],
    [2026, false],
    [1900, false],
    [2000, true],
  ])("tells whether %i is a leap year", (year, leap) => {
    expect(isLeapYear(year)).toBe(leap);
  });

  it.each([
    [1, 31],
    [2, 28],
    [4, 30],
    [12, 31],
  ])("gives the length of month %i of 2026", (month, length) => {
    expect(daysInMonth(2026, month)).toBe(length);
  });

  it("gives 29 days to February of a leap year", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
  });
});

describe("formatCalendarDate", () => {
  it("pads the year, the month and the day", () => {
    expect(formatCalendarDate(unsafeCalendarDate(2026, 1, 4))).toBe(
      "2026-01-04",
    );
    expect(formatCalendarDate(unsafeCalendarDate(7, 12, 31))).toBe(
      "0007-12-31",
    );
  });

  it("round trips every date it reads", () => {
    for (const text of ["2026-11-11", "2024-02-29", "1999-12-31"]) {
      expect(formatCalendarDate(parsed(text))).toBe(text);
    }
  });
});

describe("date arithmetic", () => {
  it("crosses the end of a month", () => {
    expect(nextDay(unsafeCalendarDate(2026, 1, 31))).toEqual(
      unsafeCalendarDate(2026, 2, 1),
    );
  });

  it("crosses the end of a year in both directions", () => {
    expect(nextDay(unsafeCalendarDate(2026, 12, 31))).toEqual(
      unsafeCalendarDate(2027, 1, 1),
    );
    expect(previousDay(unsafeCalendarDate(2026, 1, 1))).toEqual(
      unsafeCalendarDate(2025, 12, 31),
    );
  });

  it("crosses the end of February of a leap year", () => {
    expect(nextDay(unsafeCalendarDate(2024, 2, 28))).toEqual(
      unsafeCalendarDate(2024, 2, 29),
    );
    expect(nextDay(unsafeCalendarDate(2024, 2, 29))).toEqual(
      unsafeCalendarDate(2024, 3, 1),
    );
  });

  it("adds and subtracts whole years", () => {
    expect(addDays(unsafeCalendarDate(2026, 1, 1), 365)).toEqual(
      unsafeCalendarDate(2027, 1, 1),
    );
    expect(addDays(unsafeCalendarDate(2024, 1, 1), 366)).toEqual(
      unsafeCalendarDate(2025, 1, 1),
    );
  });

  it("counts the days between two dates", () => {
    expect(
      daysBetween(
        unsafeCalendarDate(2026, 11, 9),
        unsafeCalendarDate(2026, 11, 11),
      ),
    ).toBe(2);
    expect(
      daysBetween(
        unsafeCalendarDate(2026, 11, 11),
        unsafeCalendarDate(2026, 11, 11),
      ),
    ).toBe(0);
    expect(
      daysBetween(
        unsafeCalendarDate(2026, 11, 11),
        unsafeCalendarDate(2026, 11, 9),
      ),
    ).toBe(-2);
  });

  it("counts a leap year as 366 days", () => {
    expect(
      daysBetween(
        unsafeCalendarDate(2024, 1, 1),
        unsafeCalendarDate(2025, 1, 1),
      ),
    ).toBe(366);
  });
});

describe("comparing dates", () => {
  it("orders two dates", () => {
    const earlier = unsafeCalendarDate(2026, 11, 9);
    const later = unsafeCalendarDate(2026, 11, 11);

    expect(compareCalendarDates(earlier, later)).toBeLessThan(0);
    expect(compareCalendarDates(later, earlier)).toBeGreaterThan(0);
    expect(compareCalendarDates(later, later)).toBe(0);
  });

  it("tells equal dates apart from different ones", () => {
    expect(
      calendarDatesEqual(
        unsafeCalendarDate(2026, 11, 11),
        unsafeCalendarDate(2026, 11, 11),
      ),
    ).toBe(true);
    expect(
      calendarDatesEqual(
        unsafeCalendarDate(2026, 11, 11),
        unsafeCalendarDate(2026, 11, 12),
      ),
    ).toBe(false);
  });
});

describe("calendarDateRange", () => {
  it("lists every date from the first to the last, both included", () => {
    const dates = calendarDateRange(
      unsafeCalendarDate(2026, 2, 27),
      unsafeCalendarDate(2026, 3, 2),
    );

    expect(dates.map(formatCalendarDate)).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
  });

  it("lists one date when both bounds are the same day", () => {
    const date = unsafeCalendarDate(2026, 11, 11);

    expect(calendarDateRange(date, date)).toEqual([date]);
  });

  it("lists nothing when the last date is before the first", () => {
    expect(
      calendarDateRange(
        unsafeCalendarDate(2026, 11, 11),
        unsafeCalendarDate(2026, 11, 10),
      ),
    ).toEqual([]);
  });
});

describe("dayOfYear", () => {
  it.each([
    ["2026-01-01", 1],
    ["2026-12-31", 365],
    ["2024-12-31", 366],
  ])("numbers %s within its year", (text, ordinal) => {
    expect(dayOfYear(parsed(text))).toBe(ordinal);
  });
});

describe("unsafeCalendarDate", () => {
  it("refuses to build a date that does not exist", () => {
    expect(() => unsafeCalendarDate(2026, 2, 30)).toThrow(
      "2026-2-30 is not an existing calendar date",
    );
  });
});
