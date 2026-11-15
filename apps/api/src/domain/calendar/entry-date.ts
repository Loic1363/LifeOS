import { type CalendarDate, previousDay } from "./calendar-date.js";
import { localCalendarDate, localMinuteOfDay } from "./local-day.js";
import { MINUTES_PER_HOUR } from "./time-of-day.js";

export const ENTRY_DAY_START_HOUR = 5;
export const ENTRY_DAY_START_MINUTE = ENTRY_DAY_START_HOUR * MINUTES_PER_HOUR;

export function defaultEntryDate(instant: Date): CalendarDate {
  const today = localCalendarDate(instant);
  return localMinuteOfDay(instant) < ENTRY_DAY_START_MINUTE
    ? previousDay(today)
    : today;
}
