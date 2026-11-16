import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "./calendar-date.js";
import {
  calendarMomentOf,
  logDayShiftMinutes,
  minuteOfLogDay,
  startsOnNextCalendarDate,
} from "./log-day-time.js";

const SATURDAY = unsafeCalendarDate(2026, 11, 14);
const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const MONDAY = unsafeCalendarDate(2026, 11, 16);

describe("startsOnNextCalendarDate", () => {
  it("is true from 00:00 to 04:59 of a log day", () => {
    expect(startsOnNextCalendarDate(0)).toBe(true);
    expect(startsOnNextCalendarDate(60)).toBe(true);
    expect(startsOnNextCalendarDate(4 * 60 + 59)).toBe(true);
  });

  it("is false from 05:00 to 23:59", () => {
    expect(startsOnNextCalendarDate(5 * 60)).toBe(false);
    expect(startsOnNextCalendarDate(12 * 60)).toBe(false);
    expect(startsOnNextCalendarDate(23 * 60 + 59)).toBe(false);
  });
});

describe("minuteOfLogDay", () => {
  it("counts a start before five after the whole evening of its log day", () => {
    expect(minuteOfLogDay(60)).toBe(24 * 60 + 60);
    expect(minuteOfLogDay(4 * 60 + 59)).toBe(24 * 60 + 4 * 60 + 59);
    expect(minuteOfLogDay(60)).toBeGreaterThan(minuteOfLogDay(23 * 60));
  });

  it("leaves a start from five onwards where it is", () => {
    expect(minuteOfLogDay(5 * 60)).toBe(5 * 60);
    expect(minuteOfLogDay(23 * 60 + 59)).toBe(23 * 60 + 59);
  });

  it("gives the shift on its own, for an end that follows its start", () => {
    expect(logDayShiftMinutes(60)).toBe(24 * 60);
    expect(logDayShiftMinutes(5 * 60)).toBe(0);
  });
});

describe("calendarMomentOf", () => {
  it("stays on the log day before midnight", () => {
    expect(calendarMomentOf(SATURDAY, 21 * 60 + 15)).toEqual({
      date: SATURDAY,
      minute: 21 * 60 + 15,
    });
  });

  it("moves to the next calendar date after midnight", () => {
    expect(calendarMomentOf(SATURDAY, minuteOfLogDay(60))).toEqual({
      date: SUNDAY,
      minute: 60,
    });
    expect(calendarMomentOf(SATURDAY, 24 * 60)).toEqual({
      date: SUNDAY,
      minute: 0,
    });
  });

  it("reaches the date after that for an end two midnights later", () => {
    expect(calendarMomentOf(SATURDAY, 48 * 60 + 30)).toEqual({
      date: MONDAY,
      minute: 30,
    });
  });
});
