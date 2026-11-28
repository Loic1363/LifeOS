import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import { SCORE_WINDOW_DAYS } from "../score/score-rules.js";

export interface ScoreBuildUp {
  readonly day: number;
  readonly days: number;
}

export function scoreBuildUp(
  startDate: CalendarDate | null,
  today: CalendarDate,
): ScoreBuildUp | null {
  if (startDate === null) {
    return null;
  }
  const day = daysBetween(startDate, today) + 1;
  return day < 1 || day > SCORE_WINDOW_DAYS
    ? null
    : { day, days: SCORE_WINDOW_DAYS };
}
