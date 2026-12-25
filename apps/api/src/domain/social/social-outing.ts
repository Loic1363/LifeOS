import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { logDayShiftMinutes } from "../calendar/log-day-time.js";

export interface SocialPerson {
  readonly id: number;
  readonly name: string;
}

export interface SocialOuting {
  readonly date: CalendarDate;
  readonly position: number;
  readonly description: string;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly people: readonly SocialPerson[];
}

export interface DatePeriod {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface LogDaySpan {
  readonly from: number;
  readonly to: number;
}

export function periodEndingOn(date: CalendarDate, days: number): DatePeriod {
  return { from: addDays(date, 1 - days), to: date };
}

export function isInPeriod(date: CalendarDate, period: DatePeriod): boolean {
  return (
    compareCalendarDates(date, period.from) >= 0 &&
    compareCalendarDates(date, period.to) <= 0
  );
}

export function outingsIn(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): readonly SocialOuting[] {
  return outings.filter((outing) => isInPeriod(outing.date, period));
}

export function laterDate(
  left: CalendarDate,
  right: CalendarDate,
): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

export function inOutingOrder(left: SocialOuting, right: SocialOuting): number {
  return (
    compareCalendarDates(left.date, right.date) ||
    left.position - right.position
  );
}

export function latestFirst(
  outings: readonly SocialOuting[],
): readonly SocialOuting[] {
  return [...outings].sort((left, right) => inOutingOrder(right, left));
}

export function startOfLogDay(outing: SocialOuting): number | null {
  return outing.startMinute === null
    ? null
    : outing.startMinute + logDayShiftMinutes(outing.startMinute);
}

export function spanOfLogDay(outing: SocialOuting): LogDaySpan | null {
  const { startMinute, endMinute } = outing;
  if (startMinute === null || endMinute === null) {
    return null;
  }
  const shift = logDayShiftMinutes(startMinute);
  return { from: startMinute + shift, to: endMinute + shift };
}

export function hasEnd(outing: SocialOuting): boolean {
  return spanOfLogDay(outing) !== null;
}
