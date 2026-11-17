import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../../calendar/iso-week.js";

export interface TraitWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly weeks: number;
}

export function windowOfWeeks(
  weekEnd: CalendarDate,
  weeks: number,
): TraitWindow {
  return {
    from: addDays(weekEnd, 1 - weeks * DAYS_PER_WEEK),
    to: weekEnd,
    weeks,
  };
}

export function isInside(date: CalendarDate, window: TraitWindow): boolean {
  return (
    compareCalendarDates(date, window.from) >= 0 &&
    compareCalendarDates(date, window.to) <= 0
  );
}

export function perWeek(total: number, window: TraitWindow): number {
  return total / window.weeks;
}
