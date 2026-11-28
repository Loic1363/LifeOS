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
import { type DayLog, hasRealWeight, isLogged } from "../day/day-log.js";
import {
  alcoholicDrinks,
  alcoholicKcal,
  alcoholUnits,
  beerMl,
  sugaryKcal,
} from "../day/day-totals.js";
import { bodyWeightKgOf, drinksKcal } from "../day/drink-energy.js";
import type { DrinkServing } from "../day/drink-serving.js";
import { isAlcoholFree } from "../day/drink-statistics.js";
import { alcoholFreeWeeksInARow } from "./alcohol-free-weeks.js";
import type { Goals } from "./goals.js";

export interface WeeklyAlcoholProgress {
  readonly drinks: number;
  readonly limitDrinks: number | null;
  readonly overLimit: boolean | null;
  readonly beerMl: number;
  readonly unitsUsed: number;
  readonly alcoholFreeDays: number;
  readonly alcoholFreeDaysTarget: number | null;
  readonly alcoholFreeWeeksInARow: number;
}

export interface WeeklyWeightProgress {
  readonly startWeightKg: number | null;
  readonly endWeightKg: number | null;
  readonly changeKg: number | null;
  readonly targetChangeKg: number | null;
  readonly differenceKg: number | null;
}

export interface WeeklyDrinksEnergy {
  readonly kcal: number;
  readonly bodyWeightKg: number;
  readonly alcoholicKcal: number;
  readonly alcoholicBodyWeightKg: number;
  readonly sugaryKcal: number;
}

export interface WeekFigures {
  readonly drinks: number;
  readonly beerMl: number;
  readonly alcoholFreeDays: number;
  readonly alcoholUnits: number;
  readonly alcoholicKcal: number;
  readonly drinksKcal: number;
  readonly weightChangeKg: number | null;
  readonly loggedDays: number;
}

export interface WeekChanges {
  readonly drinks: number;
  readonly alcoholUnits: number;
  readonly alcoholUnitsFraction: number | null;
  readonly alcoholicKcal: number;
  readonly drinksKcal: number;
  readonly weightChangeKg: number | null;
  readonly loggedDays: number;
}

export interface WeekComparison {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly days: number;
  readonly complete: boolean;
  readonly current: WeekFigures;
  readonly previousWeek: IsoWeek;
  readonly previousFrom: CalendarDate;
  readonly previousTo: CalendarDate;
  readonly previous: WeekFigures;
  readonly changes: WeekChanges;
}

export interface WeeklyProgress {
  readonly week: IsoWeek;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly loggedDays: number;
  readonly alcohol: WeeklyAlcoholProgress;
  readonly weight: WeeklyWeightProgress;
  readonly drinksEnergy: WeeklyDrinksEnergy;
  readonly comparison: WeekComparison;
}

export interface WeeklyProgressInput {
  readonly week: IsoWeek;
  readonly days: readonly DayLog[];
  readonly weightBeforeDays: number | null;
  readonly goals: Goals;
  readonly comparedThrough?: CalendarDate;
}

function daysWithin(
  days: readonly DayLog[],
  from: CalendarDate,
  to: CalendarDate,
): readonly DayLog[] {
  return days.filter(
    (day) =>
      compareCalendarDates(day.date, from) >= 0 &&
      compareCalendarDates(day.date, to) <= 0,
  );
}

function lastWeighInOf(days: readonly DayLog[]): number | null {
  return (
    [...days]
      .filter(hasRealWeight)
      .sort((left, right) => compareCalendarDates(left.date, right.date))
      .at(-1)?.weightKg ?? null
  );
}

function lastWeighInBefore(
  days: readonly DayLog[],
  date: CalendarDate,
  weightBeforeDays: number | null,
): number | null {
  return (
    lastWeighInOf(
      days.filter((day) => compareCalendarDates(day.date, date) < 0),
    ) ?? weightBeforeDays
  );
}

function sumOf(
  days: readonly DayLog[],
  measure: (drinks: readonly DrinkServing[]) => number,
): number {
  return days.reduce((total, day) => total + measure(day.drinks), 0);
}

function differenceOf(
  value: number | null,
  reference: number | null,
): number | null {
  return value === null || reference === null ? null : value - reference;
}

function alcoholProgress(
  input: WeeklyProgressInput,
  days: readonly DayLog[],
): WeeklyAlcoholProgress {
  const drinks = sumOf(days, alcoholicDrinks);
  const limitDrinks = input.goals.weeklyDrinkLimit;
  return {
    drinks,
    limitDrinks,
    overLimit: limitDrinks === null ? null : drinks > limitDrinks,
    beerMl: sumOf(days, beerMl),
    unitsUsed: sumOf(days, alcoholUnits),
    alcoholFreeDays: days.filter(isAlcoholFree).length,
    alcoholFreeDaysTarget: input.goals.weeklyAlcoholFreeDays,
    alcoholFreeWeeksInARow: alcoholFreeWeeksInARow(input.days, input.week),
  };
}

function weightProgress(
  days: readonly DayLog[],
  startWeightKg: number | null,
  goals: Goals,
): WeeklyWeightProgress {
  const endWeightKg = lastWeighInOf(days);
  const changeKg = differenceOf(endWeightKg, startWeightKg);
  const targetChangeKg = goals.weeklyWeightChangeKg;
  return {
    startWeightKg,
    endWeightKg,
    changeKg,
    targetChangeKg,
    differenceKg: differenceOf(changeKg, targetChangeKg),
  };
}

function drinksEnergy(days: readonly DayLog[]): WeeklyDrinksEnergy {
  const kcal = sumOf(days, drinksKcal);
  const alcoholic = sumOf(days, alcoholicKcal);
  return {
    kcal,
    bodyWeightKg: bodyWeightKgOf(kcal),
    alcoholicKcal: alcoholic,
    alcoholicBodyWeightKg: bodyWeightKgOf(alcoholic),
    sugaryKcal: sumOf(days, sugaryKcal),
  };
}

function figuresOf(
  input: WeeklyProgressInput,
  from: CalendarDate,
  to: CalendarDate,
): WeekFigures {
  const days = daysWithin(input.days, from, to);
  return {
    drinks: sumOf(days, alcoholicDrinks),
    beerMl: sumOf(days, beerMl),
    alcoholFreeDays: days.filter(isAlcoholFree).length,
    alcoholUnits: sumOf(days, alcoholUnits),
    alcoholicKcal: sumOf(days, alcoholicKcal),
    drinksKcal: sumOf(days, drinksKcal),
    weightChangeKg: differenceOf(
      lastWeighInOf(days),
      lastWeighInBefore(input.days, from, input.weightBeforeDays),
    ),
    loggedDays: days.filter(isLogged).length,
  };
}

function changesBetween(
  current: WeekFigures,
  previous: WeekFigures,
): WeekChanges {
  const alcoholChange = current.alcoholUnits - previous.alcoholUnits;
  return {
    drinks: current.drinks - previous.drinks,
    alcoholUnits: alcoholChange,
    alcoholUnitsFraction:
      previous.alcoholUnits === 0
        ? null
        : alcoholChange / previous.alcoholUnits,
    alcoholicKcal: current.alcoholicKcal - previous.alcoholicKcal,
    drinksKcal: current.drinksKcal - previous.drinksKcal,
    weightChangeKg: differenceOf(
      current.weightChangeKg,
      previous.weightChangeKg,
    ),
    loggedDays: current.loggedDays - previous.loggedDays,
  };
}

function comparedThroughOf(
  input: WeeklyProgressInput,
  from: CalendarDate,
  to: CalendarDate,
): CalendarDate {
  const requested = input.comparedThrough;
  if (
    requested === undefined ||
    compareCalendarDates(requested, from) < 0 ||
    compareCalendarDates(requested, to) > 0
  ) {
    return to;
  }
  return requested;
}

function weekComparison(
  input: WeeklyProgressInput,
  from: CalendarDate,
  to: CalendarDate,
): WeekComparison {
  const through = comparedThroughOf(input, from, to);
  const previousFrom = addDays(from, -DAYS_PER_WEEK);
  const previousTo = addDays(through, -DAYS_PER_WEEK);
  const current = figuresOf(input, from, through);
  const previous = figuresOf(input, previousFrom, previousTo);
  const days = daysBetween(from, through) + 1;
  return {
    from,
    to: through,
    days,
    complete: days === DAYS_PER_WEEK,
    current,
    previousWeek: isoWeekOf(previousFrom),
    previousFrom,
    previousTo,
    previous,
    changes: changesBetween(current, previous),
  };
}

export function weeklyProgress(input: WeeklyProgressInput): WeeklyProgress {
  const from = isoWeekStart(input.week);
  const to = isoWeekEnd(input.week);
  const days = daysWithin(input.days, from, to);
  return {
    week: input.week,
    from,
    to,
    loggedDays: days.filter(isLogged).length,
    alcohol: alcoholProgress(input, days),
    weight: weightProgress(
      days,
      lastWeighInBefore(input.days, from, input.weightBeforeDays),
      input.goals,
    ),
    drinksEnergy: drinksEnergy(days),
    comparison: weekComparison(input, from, to),
  };
}
