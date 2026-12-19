import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import type { Language } from "../language/language.js";
import { toolsOf } from "../language/language-tools.js";
import { insightWordsOf } from "./insight-words.js";
import type { PeriodKind } from "./metric.js";

export function shortDate(date: CalendarDate, language: Language): string {
  return toolsOf(language).dayMonth(date.day, date.month);
}

function whenOfDay(
  daysAgo: number,
  date: CalendarDate,
  language: Language,
): string {
  const words = insightWordsOf(language);
  if (daysAgo === 0) {
    return words.today;
  }
  return daysAgo === 1
    ? words.yesterday
    : words.onDay(shortDate(date, language));
}

function whenOfWeek(
  date: CalendarDate,
  today: CalendarDate,
  language: Language,
): string {
  const words = insightWordsOf(language);
  const weeksAgo =
    daysBetween(isoWeekStart(isoWeekOf(date)), isoWeekStart(isoWeekOf(today))) /
    DAYS_PER_WEEK;
  if (weeksAgo === 0) {
    return words.thisWeek;
  }
  return weeksAgo === 1 ? words.lastWeek : words.inWeek(isoWeekOf(date).week);
}

export function whenOf(
  period: PeriodKind,
  date: CalendarDate,
  today: CalendarDate,
  language: Language,
): string {
  const words = insightWordsOf(language);
  const daysAgo = daysBetween(date, today);
  switch (period) {
    case "night":
      return daysAgo === 0
        ? words.lastNight
        : words.onDay(shortDate(date, language));
    case "day":
    case "weighIn":
      return whenOfDay(daysAgo, date, language);
    case "week":
      return whenOfWeek(date, today, language);
  }
}
