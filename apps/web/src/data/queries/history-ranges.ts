import {
  WEIGHT_RANGE_MAX_DAYS,
  type CalendarDateText,
} from "@lifeos/contracts";
import { addDays, addWeeks, isoWeekOf } from "../calendar/calendar-day";

import type { DayRange, WeekRange } from "../endpoints/endpoints";

export function daysEndingOn(day: CalendarDateText, days: number): DayRange {
  return { from: addDays(day, 1 - days), to: day };
}

export function weeksEndingOn(day: CalendarDateText, weeks: number): WeekRange {
  const last = isoWeekOf(day);
  return { from: addWeeks(last, 1 - weeks), to: last };
}

export function wholeWeightHistory(latestDay: CalendarDateText): DayRange {
  return daysEndingOn(latestDay, WEIGHT_RANGE_MAX_DAYS);
}

const DAYS_PER_WEEK = 7;

export function weekDaysEndingOn(
  day: CalendarDateText,
  weeks: number,
): DayRange {
  return { from: addDays(day, (1 - weeks) * DAYS_PER_WEEK), to: day };
}
