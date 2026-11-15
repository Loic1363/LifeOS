import {
  type CalendarDate,
  daysInMonth,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";

export const MONTHS_PER_YEAR = 12;

export function monthIndex(date: CalendarDate): number {
  return date.year * MONTHS_PER_YEAR + (date.month - 1);
}

export function addMonthsKeepingDay(
  start: CalendarDate,
  months: number,
): CalendarDate {
  const index = monthIndex(start) + months;
  const year = Math.floor(index / MONTHS_PER_YEAR);
  const month = (index % MONTHS_PER_YEAR) + 1;
  return unsafeCalendarDate(
    year,
    month,
    Math.min(start.day, daysInMonth(year, month)),
  );
}
