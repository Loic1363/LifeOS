import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  addWeeks,
  daysBetween,
  earlierOf,
  isAfter,
  isBefore,
  isoWeekdayOf,
  isoWeekOf,
  isoWeekStart,
  monthEndOf,
  monthStartOf,
  toLocalDate,
  weekStartOf,
} from "./calendar-day";

describe("addDays", () => {
  it("moves forward and backward", () => {
    expect(addDays("2026-11-11", 1)).toBe("2026-11-12");
    expect(addDays("2026-11-11", -1)).toBe("2026-11-10");
    expect(addDays("2026-11-11", 0)).toBe("2026-11-11");
  });

  it("crosses months, years and leap days", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("is not shifted by daylight saving changes", () => {
    expect(addDays("2026-03-28", 1)).toBe("2026-03-29");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
    expect(addDays("2026-11-11", -365)).toBe("2025-11-11");
  });
});

describe("comparing days", () => {
  it("orders days by date", () => {
    expect(isBefore("2026-11-10", "2026-11-11")).toBe(true);
    expect(isBefore("2026-11-11", "2026-11-11")).toBe(false);
    expect(isAfter("2026-11-12", "2026-11-11")).toBe(true);
    expect(isAfter("2025-12-31", "2026-01-01")).toBe(false);
  });

  it("picks the earlier of two days", () => {
    expect(earlierOf("2026-11-10", "2026-11-11")).toBe("2026-11-10");
    expect(earlierOf("2026-11-12", "2026-11-11")).toBe("2026-11-11");
  });
});

describe("toLocalDate", () => {
  it("gives the same calendar day in local time", () => {
    const date = toLocalDate("2026-11-11");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2026, 10, 11,
    ]);
    expect(date.getDay()).toBe(3);
  });
});

describe("isoWeekOf", () => {
  it.each([
    ["2026-11-09", "2026-W46"],
    ["2026-11-11", "2026-W46"],
    ["2026-11-15", "2026-W46"],
    ["2026-11-16", "2026-W47"],
    ["2026-01-01", "2026-W01"],
    ["2025-12-29", "2026-W01"],
    ["2025-12-28", "2025-W52"],
    ["2026-12-28", "2026-W53"],
    ["2027-01-03", "2026-W53"],
    ["2027-01-04", "2027-W01"],
    ["2021-01-03", "2020-W53"],
    ["2024-12-30", "2025-W01"],
  ])("puts %s in %s", (day, week) => {
    expect(isoWeekOf(day)).toBe(week);
  });
});

describe("daysBetween", () => {
  it("counts the days from one day to another", () => {
    expect(daysBetween("2026-11-09", "2026-11-12")).toBe(3);
    expect(daysBetween("2026-11-12", "2026-11-12")).toBe(0);
    expect(daysBetween("2026-11-12", "2026-11-09")).toBe(-3);
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2025-11-12", "2026-11-12")).toBe(365);
  });
});

describe("weekStartOf", () => {
  it("gives the Monday of the week of a day", () => {
    expect(weekStartOf("2026-11-12")).toBe("2026-11-09");
    expect(weekStartOf("2026-11-09")).toBe("2026-11-09");
    expect(weekStartOf("2026-11-15")).toBe("2026-11-09");
    expect(weekStartOf("2027-01-01")).toBe("2026-12-28");
  });
});

describe("isoWeekStart", () => {
  it("gives the Monday an ISO week starts on", () => {
    expect(isoWeekStart("2026-W46")).toBe("2026-11-09");
    expect(isoWeekStart("2026-W01")).toBe("2025-12-29");
    expect(isoWeekStart("2026-W53")).toBe("2026-12-28");
    expect(isoWeekStart("2027-W01")).toBe("2027-01-04");
  });

  it("is the inverse of isoWeekOf", () => {
    for (const week of ["2024-W01", "2025-W52", "2026-W53", "2027-W10"]) {
      expect(isoWeekOf(isoWeekStart(week))).toBe(week);
    }
  });
});

describe("addWeeks", () => {
  it("moves across the end of a year, with or without a week 53", () => {
    expect(addWeeks("2026-W46", -11)).toBe("2026-W35");
    expect(addWeeks("2026-W52", 1)).toBe("2026-W53");
    expect(addWeeks("2026-W53", 1)).toBe("2027-W01");
    expect(addWeeks("2026-W01", -1)).toBe("2025-W52");
    expect(addWeeks("2026-W46", 0)).toBe("2026-W46");
  });
});

describe("months", () => {
  it("finds the first and the last day of a month", () => {
    expect(monthStartOf("2026-11-14")).toBe("2026-11-01");
    expect(monthEndOf("2026-11-14")).toBe("2026-11-30");
    expect(monthEndOf("2028-02-10")).toBe("2028-02-29");
    expect(monthEndOf("2026-12-31")).toBe("2026-12-31");
  });

  it("adds months, keeping the day or falling on the last day of the month", () => {
    expect(addMonths("2026-11-14", 1)).toBe("2026-12-14");
    expect(addMonths("2026-11-14", 2)).toBe("2027-01-14");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });

  it("numbers the weekdays from Monday", () => {
    expect(isoWeekdayOf("2026-11-09")).toBe(1);
    expect(isoWeekdayOf("2026-11-14")).toBe(6);
    expect(isoWeekdayOf("2026-11-15")).toBe(7);
  });
});
