import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  compareCalendarDates,
  daysBetween,
  daysInMonth,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
  isoWeekday,
} from "../calendar/iso-week.js";
import { MONTHS_PER_YEAR, monthIndex } from "../calendars/month-arithmetic.js";
import type { GoalPeriod } from "./plan-rhythm.js";

export interface DateSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export function laterOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

export function earlierOf(
  left: CalendarDate,
  right: CalendarDate,
): CalendarDate {
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

export function isBefore(left: CalendarDate, right: CalendarDate): boolean {
  return compareCalendarDates(left, right) < 0;
}

export function isAfter(left: CalendarDate, right: CalendarDate): boolean {
  return compareCalendarDates(left, right) > 0;
}

export function isWithinSpan(date: CalendarDate, span: DateSpan): boolean {
  return !isBefore(date, span.from) && !isAfter(date, span.to);
}

export function spanDays(span: DateSpan): number {
  return daysBetween(span.from, span.to) + 1;
}

export function weekdayDatesBetween(
  weekdays: readonly number[],
  from: CalendarDate,
  to: CalendarDate,
): readonly CalendarDate[] {
  return calendarDateRange(from, to).filter((date) =>
    weekdays.includes(isoWeekday(date)),
  );
}

export function dayOfMonthIn(
  year: number,
  month: number,
  dayOfMonth: number,
): CalendarDate {
  return unsafeCalendarDate(
    year,
    month,
    Math.min(dayOfMonth, daysInMonth(year, month)),
  );
}

function monthOfIndex(index: number): { year: number; month: number } {
  return {
    year: Math.floor(index / MONTHS_PER_YEAR),
    month: (index % MONTHS_PER_YEAR) + 1,
  };
}

export function monthlyDatesBetween(
  dayOfMonth: number,
  from: CalendarDate,
  to: CalendarDate,
): readonly CalendarDate[] {
  const dates: CalendarDate[] = [];
  for (let index = monthIndex(from); index <= monthIndex(to); index += 1) {
    const { year, month } = monthOfIndex(index);
    const date = dayOfMonthIn(year, month, dayOfMonth);
    if (isWithinSpan(date, { from, to })) {
      dates.push(date);
    }
  }
  return dates;
}

export function nextMonthlyDate(
  dayOfMonth: number,
  after: CalendarDate,
): CalendarDate {
  const { year, month } = monthOfIndex(monthIndex(after) + 1);
  const thisMonth = dayOfMonthIn(after.year, after.month, dayOfMonth);
  return isAfter(thisMonth, after)
    ? thisMonth
    : dayOfMonthIn(year, month, dayOfMonth);
}

export function nextWeekdayDate(
  weekdays: readonly number[],
  after: CalendarDate,
): CalendarDate | null {
  return (
    weekdayDatesBetween(
      weekdays,
      addDays(after, 1),
      addDays(after, DAYS_PER_WEEK),
    )[0] ?? null
  );
}

export function periodOf(period: GoalPeriod, date: CalendarDate): DateSpan {
  if (period === "week") {
    const from = isoWeekStart(isoWeekOf(date));
    return { from, to: addDays(from, DAYS_PER_WEEK - 1) };
  }
  return {
    from: unsafeCalendarDate(date.year, date.month, 1),
    to: unsafeCalendarDate(
      date.year,
      date.month,
      daysInMonth(date.year, date.month),
    ),
  };
}

export function periodsBetween(
  period: GoalPeriod,
  from: CalendarDate,
  to: CalendarDate,
): readonly DateSpan[] {
  const periods: DateSpan[] = [];
  for (
    let span = periodOf(period, from);
    !isAfter(span.from, to);
    span = periodOf(period, addDays(span.to, 1))
  ) {
    periods.push(span);
  }
  return periods;
}
