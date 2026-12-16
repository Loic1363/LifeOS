import type {
  CalendarDateText,
  StatisticsStartResponse,
} from "@lifeos/contracts";
import {
  addDays,
  brusselsMoment,
  isWithinLogDay,
  toLocalDate,
} from "../../data";
import { formatDayMonthYear } from "../../style";

export const STATISTICS_TITLE = "Statistics";
export const STATISTICS_DESCRIPTION =
  "The first day that every tab of Insights counts.";
export const START_LABEL = "Count statistics from";
export const EARLIER_DATE_HINT =
  "An earlier date brings longer series and more links.";
export const USE_FIRST_DAY = "Use the first day";
export const SAVE_START = "Save";
export const FUTURE_DATE = "Choose a day up to today.";
export const START_NOT_SAVED = "The date could not be saved. Try again later.";
export const EARLIEST_START: CalendarDateText = "2000-01-01";

export function startExplanation({
  chosen,
  firstDay,
}: StatisticsStartResponse): string {
  if (firstDay === null) {
    return chosen === null
      ? "Nothing is logged yet. The first day with an entry will be used."
      : "Nothing is logged yet.";
  }
  const day = formatDayMonthYear(toLocalDate(firstDay));
  return chosen === null
    ? `${day} is the first day with an entry.`
    : `The first day with an entry is ${day}.`;
}

export function latestStartAt(now: Date): CalendarDateText {
  const { date } = brusselsMoment(now);
  return isWithinLogDay(now, date) ? date : addDays(date, -1);
}

export function isStartInRange(
  date: CalendarDateText,
  today: CalendarDateText,
): boolean {
  return date >= EARLIEST_START && date <= today;
}
