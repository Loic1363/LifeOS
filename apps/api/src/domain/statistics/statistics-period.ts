import {
  type CalendarDate,
  addDays,
  daysBetween,
} from "../calendar/calendar-date.js";
import { isoWeekday } from "../calendar/iso-week.js";
import { AVERAGE_WINDOW_DAYS } from "./statistics-thresholds.js";

export interface StatisticsPeriod {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly days: number;
}

export function periodEndingOn(
  to: CalendarDate,
  days: number,
): StatisticsPeriod {
  return { from: addDays(to, 1 - days), to, days };
}

export function withAverageLead(period: StatisticsPeriod): StatisticsPeriod {
  return periodEndingOn(period.to, period.days + AVERAGE_WINDOW_DAYS - 1);
}

export function dayIndexIn(
  period: StatisticsPeriod,
  date: CalendarDate,
): number | null {
  const index = daysBetween(period.from, date);
  return index >= 0 && index < period.days ? index : null;
}

export function weekdayAt(period: StatisticsPeriod, index: number): number {
  return isoWeekday(addDays(period.from, index));
}
