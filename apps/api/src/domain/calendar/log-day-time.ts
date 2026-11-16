import { type CalendarDate, addDays } from "./calendar-date.js";
import { ENTRY_DAY_START_MINUTE } from "./entry-date.js";
import { MINUTES_PER_DAY } from "./time-of-day.js";

export interface CalendarMoment {
  readonly date: CalendarDate;
  readonly minute: number;
}

export function startsOnNextCalendarDate(startMinute: number): boolean {
  return startMinute < ENTRY_DAY_START_MINUTE;
}

export function logDayShiftMinutes(startMinute: number): number {
  return startsOnNextCalendarDate(startMinute) ? MINUTES_PER_DAY : 0;
}

export function minuteOfLogDay(startMinute: number): number {
  return startMinute + logDayShiftMinutes(startMinute);
}

export function calendarMomentOf(
  logDay: CalendarDate,
  minuteFromLogDayMidnight: number,
): CalendarMoment {
  return {
    date: addDays(
      logDay,
      Math.floor(minuteFromLogDayMidnight / MINUTES_PER_DAY),
    ),
    minute: minuteFromLogDayMidnight % MINUTES_PER_DAY,
  };
}
