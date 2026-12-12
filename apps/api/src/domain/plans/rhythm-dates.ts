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
import type { FrequencyRhythm, WeekdaysRhythm } from "./plan-rhythm.js";

export interface DateSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export type FixedDays = Pick<WeekdaysRhythm, "weekdays" | "everyWeeks">;

export type FrequencyPeriod = Pick<FrequencyRhythm, "period" | "everyWeeks">;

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

export function weekStartOf(date: CalendarDate): CalendarDate {
  return isoWeekStart(isoWeekOf(date));
}

function weeksBetween(from: CalendarDate, to: CalendarDate): number {
  return daysBetween(weekStartOf(from), weekStartOf(to)) / DAYS_PER_WEEK;
}

export function firstFixedDay(
  weekdays: readonly number[],
  countedFrom: CalendarDate,
): CalendarDate | null {
  return (
    calendarDateRange(
      countedFrom,
      addDays(countedFrom, DAYS_PER_WEEK - 1),
    ).find((date) => weekdays.includes(isoWeekday(date))) ?? null
  );
}

export function fixedDaysBetween(
  rhythm: FixedDays,
  countedFrom: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): readonly CalendarDate[] {
  const first = firstFixedDay(rhythm.weekdays, countedFrom);
  if (first === null) {
    return [];
  }
  return calendarDateRange(laterOf(from, first), to).filter(
    (date) =>
      rhythm.weekdays.includes(isoWeekday(date)) &&
      weeksBetween(first, date) % rhythm.everyWeeks === 0,
  );
}

export function nextFixedDay(
  rhythm: FixedDays,
  countedFrom: CalendarDate,
  after: CalendarDate,
): CalendarDate | null {
  return (
    fixedDaysBetween(
      rhythm,
      countedFrom,
      addDays(after, 1),
      addDays(after, (rhythm.everyWeeks + 1) * DAYS_PER_WEEK),
    )[0] ?? null
  );
}

function monthOf(date: CalendarDate): DateSpan {
  return {
    from: unsafeCalendarDate(date.year, date.month, 1),
    to: unsafeCalendarDate(
      date.year,
      date.month,
      daysInMonth(date.year, date.month),
    ),
  };
}

export function periodOf(
  rhythm: FrequencyPeriod,
  countedFrom: CalendarDate,
  date: CalendarDate,
): DateSpan {
  if (rhythm.period === "month") {
    return monthOf(date);
  }
  const periodsAway = Math.floor(
    weeksBetween(countedFrom, date) / rhythm.everyWeeks,
  );
  const from = addDays(
    weekStartOf(countedFrom),
    periodsAway * rhythm.everyWeeks * DAYS_PER_WEEK,
  );
  return {
    from,
    to: addDays(from, rhythm.everyWeeks * DAYS_PER_WEEK - 1),
  };
}

export function periodsBetween(
  rhythm: FrequencyPeriod,
  countedFrom: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): readonly DateSpan[] {
  const periods: DateSpan[] = [];
  for (
    let span = periodOf(rhythm, countedFrom, from);
    !isAfter(span.from, to);
    span = periodOf(rhythm, countedFrom, addDays(span.to, 1))
  ) {
    periods.push(span);
  }
  return periods;
}
