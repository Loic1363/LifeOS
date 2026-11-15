import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { SCORE_WINDOW_DAYS } from "./score-rules.js";

export interface ScoreWindow {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export function scoreWindowEndingOn(date: CalendarDate): ScoreWindow {
  return { from: addDays(date, 1 - SCORE_WINDOW_DAYS), to: date };
}

export function isWithin(date: CalendarDate, window: ScoreWindow): boolean {
  return (
    compareCalendarDates(date, window.from) >= 0 &&
    compareCalendarDates(date, window.to) <= 0
  );
}
