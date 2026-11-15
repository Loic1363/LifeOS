import { describe, expect, it } from "vitest";
import { formatCalendarDate } from "./calendar-date.js";
import { ENTRY_DAY_START_MINUTE, defaultEntryDate } from "./entry-date.js";
import { TIME_ZONE, localCalendarDate, localMinuteOfDay } from "./local-day.js";

function entryDate(instant: string): string {
  return formatCalendarDate(defaultEntryDate(new Date(instant)));
}

describe("the Europe/Brussels clock", () => {
  it("is the time zone of the log", () => {
    expect(TIME_ZONE).toBe("Europe/Brussels");
  });

  it("reads the local date and minute in winter, one hour ahead of UTC", () => {
    const instant = new Date("2026-11-11T03:59:00Z");

    expect(formatCalendarDate(localCalendarDate(instant))).toBe("2026-11-11");
    expect(localMinuteOfDay(instant)).toBe(4 * 60 + 59);
  });

  it("reads the local date and minute in summer, two hours ahead of UTC", () => {
    const instant = new Date("2026-07-15T02:59:00Z");

    expect(formatCalendarDate(localCalendarDate(instant))).toBe("2026-07-15");
    expect(localMinuteOfDay(instant)).toBe(4 * 60 + 59);
  });

  it("reads local midnight as the next date", () => {
    const instant = new Date("2026-11-11T23:00:00Z");

    expect(formatCalendarDate(localCalendarDate(instant))).toBe("2026-11-12");
    expect(localMinuteOfDay(instant)).toBe(0);
  });
});

describe("defaultEntryDate", () => {
  it("starts the entry day at 05:00", () => {
    expect(ENTRY_DAY_START_MINUTE).toBe(300);
  });

  it("gives the previous date at 04:59 local time", () => {
    expect(entryDate("2026-11-11T03:59:00Z")).toBe("2026-11-10");
  });

  it("gives the same date at 05:00 local time", () => {
    expect(entryDate("2026-11-11T04:00:00Z")).toBe("2026-11-11");
  });

  it("gives the previous date just after local midnight", () => {
    expect(entryDate("2026-11-10T23:01:00Z")).toBe("2026-11-10");
  });

  it("gives the same date during the day and late in the evening", () => {
    expect(entryDate("2026-11-11T12:00:00Z")).toBe("2026-11-11");
    expect(entryDate("2026-11-11T22:45:00Z")).toBe("2026-11-11");
  });

  it("holds the 04:59 and 05:00 boundary in summer time as well", () => {
    expect(entryDate("2026-07-15T02:59:00Z")).toBe("2026-07-14");
    expect(entryDate("2026-07-15T03:00:00Z")).toBe("2026-07-15");
  });

  it("crosses the end of a month and of a year", () => {
    expect(entryDate("2026-03-01T03:00:00Z")).toBe("2026-02-28");
    expect(entryDate("2027-01-01T03:00:00Z")).toBe("2026-12-31");
  });
});
