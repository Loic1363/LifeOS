import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../day/day-log.js";
import { alcoholicDrinks } from "../day/day-totals.js";
import { type DatePeriod, isInPeriod } from "./social-outing.js";

export const COMPARED_DAYS = 90;
export const LEAST_COMPARED_NIGHTS = 5;

export interface ScoredNight {
  readonly date: CalendarDate;
  readonly score: number | null;
}

export interface ComparedGroup {
  readonly count: number;
  readonly average: number | null;
}

export interface OutingDayComparison {
  readonly period: DatePeriod;
  readonly outingDays: ComparedGroup;
  readonly otherDays: ComparedGroup;
  readonly difference: number | null;
}

export interface SleepAfterOutings extends OutingDayComparison {
  readonly enough: boolean;
}

function groupOf(values: readonly number[]): ComparedGroup {
  return {
    count: values.length,
    average:
      values.length === 0
        ? null
        : values.reduce((sum, value) => sum + value, 0) / values.length,
  };
}

function comparisonOf(
  period: DatePeriod,
  outingValues: readonly number[],
  otherValues: readonly number[],
): OutingDayComparison {
  const outingDays = groupOf(outingValues);
  const otherDays = groupOf(otherValues);
  return {
    period,
    outingDays,
    otherDays,
    difference:
      outingDays.average === null || otherDays.average === null
        ? null
        : outingDays.average - otherDays.average,
  };
}

function loggedDaysOf(days: readonly DayLog[]): ReadonlyMap<string, DayLog> {
  return new Map(
    days.filter(isLogged).map((day) => [formatCalendarDate(day.date), day]),
  );
}

function loggedDaysIn(
  days: readonly DayLog[],
  period: DatePeriod,
): readonly DayLog[] {
  return [...loggedDaysOf(days).values()].filter((day) =>
    isInPeriod(day.date, period),
  );
}

export function logDayBefore(night: CalendarDate): CalendarDate {
  return addDays(night, -1);
}

export function sleepAfterOutings(
  days: readonly DayLog[],
  nights: readonly ScoredNight[],
  period: DatePeriod,
): SleepAfterOutings {
  const logged = loggedDaysOf(days);
  const after: number[] = [];
  const other: number[] = [];
  for (const night of nights) {
    if (night.score === null || !isInPeriod(night.date, period)) {
      continue;
    }
    const day = logged.get(formatCalendarDate(logDayBefore(night.date)));
    if (day === undefined) {
      continue;
    }
    (day.outings.length > 0 ? after : other).push(night.score);
  }
  const comparison = comparisonOf(period, after, other);
  return {
    ...comparison,
    enough:
      comparison.outingDays.count >= LEAST_COMPARED_NIGHTS &&
      comparison.otherDays.count >= LEAST_COMPARED_NIGHTS,
  };
}

export function drinksOnOutingDays(
  days: readonly DayLog[],
  period: DatePeriod,
): OutingDayComparison {
  const outing: number[] = [];
  const other: number[] = [];
  for (const day of loggedDaysIn(days, period)) {
    (day.outings.length > 0 ? outing : other).push(alcoholicDrinks(day.drinks));
  }
  return comparisonOf(period, outing, other);
}
