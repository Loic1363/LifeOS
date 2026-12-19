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
import type { Wording } from "../../style";

export const EARLIEST_START: CalendarDateText = "2000-01-01";

export function startExplanation(
  { chosen, firstDay }: StatisticsStartResponse,
  { messages, formats }: Wording,
): string {
  const words = messages.settings.statistics;
  if (firstDay === null) {
    return chosen === null ? words.nothingLoggedAutomatic : words.nothingLogged;
  }
  const day = formats.formatDayMonthYear(toLocalDate(firstDay));
  return chosen === null ? words.isFirstDay(day) : words.firstDayIs(day);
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
