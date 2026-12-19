import {
  type CalendarDate,
  addDays,
  daysBetween,
} from "../calendar/calendar-date.js";
import { isoWeekday } from "../calendar/iso-week.js";
import { shortDate } from "../insights/insight-when.js";
import type { Language } from "../language/language.js";
import { statisticsWordsOf } from "./statistics-words.js";
import {
  AVERAGE_WINDOW_DAYS,
  SENTENCE_PERIOD_DAYS,
  type StatisticsPeriodDays,
} from "./statistics-thresholds.js";

export interface StatisticsPeriod {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly days: number;
}

export type AskedPeriod = StatisticsPeriodDays | null;

export function periodEndingOn(
  to: CalendarDate,
  days: number,
): StatisticsPeriod {
  return { from: addDays(to, 1 - days), to, days };
}

export function periodSince(
  start: CalendarDate,
  today: CalendarDate,
): StatisticsPeriod {
  return periodEndingOn(today, daysBetween(start, today) + 1);
}

function latestDaysSince(
  start: CalendarDate,
  today: CalendarDate,
  days: number,
): StatisticsPeriod {
  const since = periodSince(start, today);
  return days < since.days ? periodEndingOn(today, days) : since;
}

export function shownPeriod(
  asked: AskedPeriod,
  start: CalendarDate,
  today: CalendarDate,
): StatisticsPeriod {
  return asked === null
    ? periodSince(start, today)
    : latestDaysSince(start, today, asked);
}

export function sentencePeriod(
  start: CalendarDate,
  today: CalendarDate,
): StatisticsPeriod {
  return latestDaysSince(start, today, SENTENCE_PERIOD_DAYS);
}

export function sentencePeriodText(
  period: StatisticsPeriod,
  language: Language,
): string {
  const { overLastDays, since } = statisticsWordsOf(language);
  return period.days < SENTENCE_PERIOD_DAYS
    ? since(shortDate(period.from, language))
    : overLastDays(period.days);
}

export function loadedPeriod(
  asked: AskedPeriod,
  start: CalendarDate,
  today: CalendarDate,
): StatisticsPeriod {
  const longest = Math.max(
    shownPeriod(asked, start, today).days,
    SENTENCE_PERIOD_DAYS,
  );
  return latestDaysSince(start, today, longest + AVERAGE_WINDOW_DAYS - 1);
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
