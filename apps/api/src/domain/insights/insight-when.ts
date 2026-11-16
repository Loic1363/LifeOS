import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import type { PeriodKind } from "./metric.js";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function shortDate(date: CalendarDate): string {
  return `${String(date.day)} ${MONTHS[date.month - 1] ?? ""}`;
}

function whenOfDay(daysAgo: number, date: CalendarDate): string {
  if (daysAgo === 0) {
    return "today";
  }
  return daysAgo === 1 ? "yesterday" : `on ${shortDate(date)}`;
}

function whenOfWeek(date: CalendarDate, today: CalendarDate): string {
  const weeksAgo =
    daysBetween(isoWeekStart(isoWeekOf(date)), isoWeekStart(isoWeekOf(today))) /
    DAYS_PER_WEEK;
  if (weeksAgo === 0) {
    return "this week";
  }
  return weeksAgo === 1
    ? "last week"
    : `in week ${String(isoWeekOf(date).week)}`;
}

export function whenOf(
  period: PeriodKind,
  date: CalendarDate,
  today: CalendarDate,
): string {
  const daysAgo = daysBetween(date, today);
  switch (period) {
    case "night":
      return daysAgo === 0 ? "last night" : `on ${shortDate(date)}`;
    case "day":
    case "weighIn":
      return whenOfDay(daysAgo, date);
    case "week":
      return whenOfWeek(date, today);
  }
}
