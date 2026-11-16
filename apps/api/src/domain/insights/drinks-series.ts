import { compareCalendarDates } from "../calendar/calendar-date.js";
import {
  type IsoWeek,
  isoWeekEnd,
  isoWeekStart,
} from "../calendar/iso-week.js";
import { type DayLog, isLogged } from "../day/day-log.js";
import {
  alcoholicDrinks,
  alcoholicKcal,
  coffeeCups,
  volumeMlByType,
} from "../day/day-totals.js";
import { isAlcoholFree } from "../day/drink-statistics.js";
import type { DatedValue } from "./metric-series.js";

export interface WeeklyDrinkValues {
  readonly drinks: readonly DatedValue[];
  readonly alcoholFreeDays: readonly DatedValue[];
  readonly energy: readonly DatedValue[];
}

function daysOfWeek(days: readonly DayLog[], week: IsoWeek): readonly DayLog[] {
  const from = isoWeekStart(week);
  const to = isoWeekEnd(week);
  return days.filter(
    (day) =>
      compareCalendarDates(day.date, from) >= 0 &&
      compareCalendarDates(day.date, to) <= 0,
  );
}

function sumOf(
  days: readonly DayLog[],
  measure: (day: DayLog) => number,
): number {
  return days.reduce((total, day) => total + measure(day), 0);
}

export function weeklyDrinkValues(
  days: readonly DayLog[],
  weeks: readonly IsoWeek[],
): WeeklyDrinkValues {
  const loggedWeeks = weeks.flatMap((week) => {
    const within = daysOfWeek(days, week);
    return within.some(isLogged)
      ? [{ date: isoWeekStart(week), days: within }]
      : [];
  });
  return {
    drinks: loggedWeeks.map((week) => ({
      date: week.date,
      value: sumOf(week.days, (day) => alcoholicDrinks(day.drinks)),
    })),
    alcoholFreeDays: loggedWeeks.map((week) => ({
      date: week.date,
      value: week.days.filter(isAlcoholFree).length,
    })),
    energy: loggedWeeks.map((week) => ({
      date: week.date,
      value: sumOf(week.days, (day) => alcoholicKcal(day.drinks)),
    })),
  };
}

export function waterValues(days: readonly DayLog[]): readonly DatedValue[] {
  return days.filter(isLogged).map((day) => ({
    date: day.date,
    value: volumeMlByType(day.drinks).water,
  }));
}

export function coffeeValues(days: readonly DayLog[]): readonly DatedValue[] {
  return days.filter(isLogged).map((day) => ({
    date: day.date,
    value: coffeeCups(day.drinks),
  }));
}
