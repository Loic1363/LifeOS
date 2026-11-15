import { describe, expect, it } from "vitest";
import { formatCalendarDate, unsafeCalendarDate } from "./calendar-date.js";
import {
  formatIsoWeek,
  isoWeek,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
  isoWeekday,
  isoWeeksEqual,
  isoWeeksInYear,
  parseIsoWeek,
} from "./iso-week.js";

function week(text: string) {
  const result = parseIsoWeek(text, ["isoWeek"]);
  if (!result.ok) {
    throw new Error(`${text} was refused`);
  }
  return result.value;
}

describe("isoWeeksInYear", () => {
  it.each([
    [2024, 52],
    [2025, 52],
    [2026, 53],
    [2020, 53],
    [2004, 53],
    [2015, 53],
  ])("gives %i weeks to %i", (year, weeks) => {
    expect(isoWeeksInYear(year)).toBe(weeks);
  });
});

describe("isoWeekday", () => {
  it.each([
    ["2026-11-09", 1],
    ["2026-11-11", 3],
    ["2026-11-15", 7],
    ["1970-01-01", 4],
  ])("numbers %s from Monday", (text, weekday) => {
    const [year, month, day] = text.split("-").map(Number);

    expect(
      isoWeekday(unsafeCalendarDate(year ?? 0, month ?? 0, day ?? 0)),
    ).toBe(weekday);
  });
});

describe("parseIsoWeek", () => {
  it("reads a well-formed week", () => {
    expect(week("2026-W46")).toEqual({ year: 2026, week: 46 });
  });

  it.each(["2026-46", "2026-W4", "2026-w46", "26-W46", "2026-W046", ""])(
    "refuses the malformed week %s",
    (text) => {
      expect(parseIsoWeek(text, ["isoWeek"])).toEqual({
        ok: false,
        issues: [
          {
            path: ["isoWeek"],
            message: "must be an ISO week in YYYY-Www format",
          },
        ],
      });
    },
  );

  it("accepts week 53 of a year that has 53 weeks", () => {
    expect(week("2026-W53")).toEqual({ year: 2026, week: 53 });
  });

  it("refuses week 53 of a year that has 52 weeks", () => {
    expect(parseIsoWeek("2025-W53", ["isoWeek"])).toEqual({
      ok: false,
      issues: [
        {
          path: ["isoWeek"],
          message: "must be an existing ISO week: 2025 has 52 weeks",
        },
      ],
    });
  });

  it("refuses week 00 and week 54", () => {
    expect(parseIsoWeek("2026-W00").ok).toBe(false);
    expect(parseIsoWeek("2026-W54").ok).toBe(false);
  });
});

describe("formatIsoWeek", () => {
  it("pads the week number to two digits", () => {
    expect(formatIsoWeek({ year: 2026, week: 1 })).toBe("2026-W01");
    expect(formatIsoWeek({ year: 2026, week: 46 })).toBe("2026-W46");
  });

  it("round trips every week it reads", () => {
    for (const text of ["2026-W01", "2026-W46", "2026-W53"]) {
      expect(formatIsoWeek(week(text))).toBe(text);
    }
  });
});

describe("isoWeekStart and isoWeekEnd", () => {
  it("runs from Monday to Sunday", () => {
    expect(formatCalendarDate(isoWeekStart(week("2026-W46")))).toBe(
      "2026-11-09",
    );
    expect(formatCalendarDate(isoWeekEnd(week("2026-W46")))).toBe("2026-11-15");
  });

  it("starts week 1 of 2026 in the previous year", () => {
    expect(formatCalendarDate(isoWeekStart(week("2026-W01")))).toBe(
      "2025-12-29",
    );
    expect(formatCalendarDate(isoWeekEnd(week("2026-W01")))).toBe("2026-01-04");
  });

  it("ends week 53 of 2026 in the next year", () => {
    expect(formatCalendarDate(isoWeekStart(week("2026-W53")))).toBe(
      "2026-12-28",
    );
    expect(formatCalendarDate(isoWeekEnd(week("2026-W53")))).toBe("2027-01-03");
  });

  it("always starts on a Monday", () => {
    for (let number = 1; number <= 53; number += 1) {
      expect(isoWeekday(isoWeekStart({ year: 2026, week: number }))).toBe(1);
    }
  });
});

describe("isoWeekOf", () => {
  it.each([
    ["2026-11-09", "2026-W46"],
    ["2026-11-11", "2026-W46"],
    ["2026-11-15", "2026-W46"],
    ["2026-11-16", "2026-W47"],
  ])("puts %s in %s", (date, expected) => {
    const [year, month, day] = date.split("-").map(Number);

    expect(
      formatIsoWeek(
        isoWeekOf(unsafeCalendarDate(year ?? 0, month ?? 0, day ?? 0)),
      ),
    ).toBe(expected);
  });

  it("puts the last days of December 2025 in the first week of 2026", () => {
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2025, 12, 29)))).toBe(
      "2026-W01",
    );
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2025, 12, 28)))).toBe(
      "2025-W52",
    );
  });

  it("puts the last days of December 2026 in week 53 of 2026", () => {
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2026, 12, 28)))).toBe(
      "2026-W53",
    );
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2026, 12, 31)))).toBe(
      "2026-W53",
    );
  });

  it("puts the first days of January 2027 in week 53 of 2026", () => {
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2027, 1, 3)))).toBe(
      "2026-W53",
    );
    expect(formatIsoWeek(isoWeekOf(unsafeCalendarDate(2027, 1, 4)))).toBe(
      "2027-W01",
    );
  });

  it("agrees with the week bounds for every day of 2026", () => {
    for (let number = 1; number <= isoWeeksInYear(2026); number += 1) {
      const current = { year: 2026, week: number };
      expect(isoWeeksEqual(isoWeekOf(isoWeekStart(current)), current)).toBe(
        true,
      );
      expect(isoWeeksEqual(isoWeekOf(isoWeekEnd(current)), current)).toBe(true);
    }
  });
});

describe("isoWeek", () => {
  it("refuses a week number outside the year", () => {
    expect(isoWeek(2025, 53, ["isoWeek"]).ok).toBe(false);
    expect(isoWeek(2026, 53, ["isoWeek"]).ok).toBe(true);
  });
});
