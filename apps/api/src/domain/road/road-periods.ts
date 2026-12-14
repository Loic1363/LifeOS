import {
  type CalendarDate,
  calendarDateRange,
  daysInMonth,
  nextDay,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type IsoWeek,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { TIME_ZONE, instantOfLocalTime } from "../calendar/local-day.js";

export interface InstantRange {
  readonly start: Date;
  readonly end: Date;
}

export interface CalendarMonth {
  readonly year: number;
  readonly month: number;
}

export interface DatePeriod {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export function dayStart(
  date: CalendarDate,
  timeZone: string = TIME_ZONE,
): Date {
  return instantOfLocalTime(date, 0, timeZone);
}

export function periodRange(
  period: DatePeriod,
  timeZone: string = TIME_ZONE,
): InstantRange {
  return {
    start: dayStart(period.from, timeZone),
    end: dayStart(nextDay(period.to), timeZone),
  };
}

export function dayRange(
  date: CalendarDate,
  timeZone: string = TIME_ZONE,
): InstantRange {
  return periodRange({ from: date, to: date }, timeZone);
}

export function monthOf(date: CalendarDate): CalendarMonth {
  return { year: date.year, month: date.month };
}

export function monthPeriod(month: CalendarMonth): DatePeriod {
  return {
    from: unsafeCalendarDate(month.year, month.month, 1),
    to: unsafeCalendarDate(
      month.year,
      month.month,
      daysInMonth(month.year, month.month),
    ),
  };
}

export function weekPeriod(week: IsoWeek): DatePeriod {
  return { from: isoWeekStart(week), to: isoWeekEnd(week) };
}

export function weekPeriodOf(date: CalendarDate): DatePeriod {
  return weekPeriod(isoWeekOf(date));
}

export function datesOf(period: DatePeriod): readonly CalendarDate[] {
  return calendarDateRange(period.from, period.to);
}

export function monthsEqual(
  left: CalendarMonth,
  right: CalendarMonth,
): boolean {
  return left.year === right.year && left.month === right.month;
}

export function formatMonth(month: CalendarMonth): string {
  return `${String(month.year).padStart(4, "0")}-${String(month.month).padStart(2, "0")}`;
}

export function overlapMilliseconds(
  first: InstantRange,
  second: InstantRange,
): number {
  const start = Math.max(first.start.getTime(), second.start.getTime());
  const end = Math.min(first.end.getTime(), second.end.getTime());
  return Math.max(0, end - start);
}

export function contains(range: InstantRange, instant: Date): boolean {
  const time = instant.getTime();
  return time >= range.start.getTime() && time < range.end.getTime();
}

export function rangesEqual(left: InstantRange, right: InstantRange): boolean {
  return (
    left.start.getTime() === right.start.getTime() &&
    left.end.getTime() === right.end.getTime()
  );
}
