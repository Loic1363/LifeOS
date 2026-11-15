import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { SCORE_CHANGE_DAYS } from "./score-rules.js";

export interface ScoreWeekDate {
  readonly week: IsoWeek;
  readonly date: CalendarDate;
}

export function scoreChangeReference(date: CalendarDate): CalendarDate {
  return addDays(date, -SCORE_CHANGE_DAYS);
}

export function scoreWeekCount(from: CalendarDate, to: CalendarDate): number {
  const firstStart = isoWeekStart(isoWeekOf(from));
  const lastStart = isoWeekStart(isoWeekOf(to));
  return daysBetween(firstStart, lastStart) / DAYS_PER_WEEK + 1;
}

export function scoreWeekDates(
  from: CalendarDate,
  to: CalendarDate,
): readonly ScoreWeekDate[] {
  const firstStart = isoWeekStart(isoWeekOf(from));
  return Array.from({ length: scoreWeekCount(from, to) }, (_, index) => {
    const week = isoWeekOf(addDays(firstStart, index * DAYS_PER_WEEK));
    const sunday = isoWeekEnd(week);
    return {
      week,
      date: compareCalendarDates(sunday, to) <= 0 ? sunday : to,
    };
  });
}
