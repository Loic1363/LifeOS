import {
  type CalendarDate,
  compareCalendarDates,
  daysBetween,
  daysInMonth,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type AlcoholWeightImpact,
  alcoholWeightImpact,
  weightImpactStart,
} from "./alcohol-weight-impact.js";
import { type DayLog, isLogged } from "./day-log.js";
import {
  alcoholicDrinks,
  alcoholicKcal,
  alcoholUnits,
  containsAlcohol,
  sugaryKcal,
} from "./day-totals.js";
import { bodyWeightKgOf, servingKcal } from "./drink-energy.js";
import type { DrinkServing } from "./drink-serving.js";

export interface DateSpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export interface LastAlcoholicDrink {
  readonly date: CalendarDate;
  readonly daysSince: number;
}

export interface MonthAlcohol {
  readonly span: DateSpan;
  readonly loggedDays: number;
  readonly alcoholFreeDays: number;
  readonly alcoholicDrinks: number;
  readonly alcoholUnits: number;
  readonly alcoholicKcal: number;
  readonly alcoholicBodyWeightKg: number;
  readonly sugaryKcal: number;
  readonly sugaryBodyWeightKg: number;
}

export interface PreviousMonthAlcohol {
  readonly span: DateSpan;
  readonly alcoholicDrinks: number;
  readonly alcoholUnits: number;
}

export interface AlcoholChange {
  readonly alcoholicDrinks: number;
  readonly alcoholicDrinksFraction: number | null;
  readonly alcoholUnits: number;
  readonly alcoholUnitsFraction: number | null;
}

export interface BeerEnergy {
  readonly span: DateSpan;
  readonly kcal: number;
  readonly bodyWeightKg: number;
}

export interface DrinkStatistics {
  readonly date: CalendarDate;
  readonly lastAlcoholicDrink: LastAlcoholicDrink | null;
  readonly month: MonthAlcohol;
  readonly previousMonth: PreviousMonthAlcohol;
  readonly changes: AlcoholChange;
  readonly beerSinceNewYear: BeerEnergy;
  readonly weightImpact: AlcoholWeightImpact;
}

export interface DrinkStatisticsInput {
  readonly date: CalendarDate;
  readonly days: readonly DayLog[];
  readonly lastAlcoholicDrinkDate: CalendarDate | null;
}

const JANUARY = 1;
const DECEMBER = 12;

export function monthToDate(date: CalendarDate): DateSpan {
  return { from: unsafeCalendarDate(date.year, date.month, 1), to: date };
}

export function previousMonthToDate(date: CalendarDate): DateSpan {
  const year = date.month === JANUARY ? date.year - 1 : date.year;
  const month = date.month === JANUARY ? DECEMBER : date.month - 1;
  return {
    from: unsafeCalendarDate(year, month, 1),
    to: unsafeCalendarDate(
      year,
      month,
      Math.min(date.day, daysInMonth(year, month)),
    ),
  };
}

export function yearToDate(date: CalendarDate): DateSpan {
  return { from: unsafeCalendarDate(date.year, JANUARY, 1), to: date };
}

function earliestOf(dates: readonly CalendarDate[]): CalendarDate {
  return dates.reduce((earliest, candidate) =>
    compareCalendarDates(candidate, earliest) < 0 ? candidate : earliest,
  );
}

export function statisticsRange(date: CalendarDate): DateSpan {
  return {
    from: earliestOf([
      previousMonthToDate(date).from,
      yearToDate(date).from,
      weightImpactStart(date),
    ]),
    to: date,
  };
}

export function isAlcoholFree(day: DayLog): boolean {
  return isLogged(day) && !day.drinks.some(containsAlcohol);
}

export function beerKcal(drinks: readonly DrinkServing[]): number {
  return drinks
    .filter((serving) => serving.type === "beer")
    .reduce((kcal, serving) => kcal + servingKcal(serving), 0);
}

function within(days: readonly DayLog[], span: DateSpan): readonly DayLog[] {
  return days.filter(
    (day) =>
      compareCalendarDates(day.date, span.from) >= 0 &&
      compareCalendarDates(day.date, span.to) <= 0,
  );
}

function sumOf(
  days: readonly DayLog[],
  measure: (drinks: readonly DrinkServing[]) => number,
): number {
  return days.reduce((total, day) => total + measure(day.drinks), 0);
}

function monthAlcohol(days: readonly DayLog[], span: DateSpan): MonthAlcohol {
  const inMonth = within(days, span);
  const kcal = sumOf(inMonth, alcoholicKcal);
  const sugary = sumOf(inMonth, sugaryKcal);
  return {
    span,
    loggedDays: inMonth.filter(isLogged).length,
    alcoholFreeDays: inMonth.filter(isAlcoholFree).length,
    alcoholicDrinks: sumOf(inMonth, alcoholicDrinks),
    alcoholUnits: sumOf(inMonth, alcoholUnits),
    alcoholicKcal: kcal,
    alcoholicBodyWeightKg: bodyWeightKgOf(kcal),
    sugaryKcal: sugary,
    sugaryBodyWeightKg: bodyWeightKgOf(sugary),
  };
}

function changeFraction(current: number, previous: number): number | null {
  return previous === 0 ? null : (current - previous) / previous;
}

function lastDrinkOf(
  date: CalendarDate,
  lastDate: CalendarDate | null,
): LastAlcoholicDrink | null {
  return lastDate === null
    ? null
    : { date: lastDate, daysSince: daysBetween(lastDate, date) };
}

export function drinkStatistics({
  date,
  days,
  lastAlcoholicDrinkDate,
}: DrinkStatisticsInput): DrinkStatistics {
  const month = monthAlcohol(days, monthToDate(date));
  const previousSpan = previousMonthToDate(date);
  const previousDays = within(days, previousSpan);
  const previousUnits = sumOf(previousDays, alcoholUnits);
  const previousDrinks = sumOf(previousDays, alcoholicDrinks);
  const beerSpan = yearToDate(date);
  const beer = sumOf(within(days, beerSpan), beerKcal);
  return {
    date,
    lastAlcoholicDrink: lastDrinkOf(date, lastAlcoholicDrinkDate),
    month,
    previousMonth: {
      span: previousSpan,
      alcoholicDrinks: previousDrinks,
      alcoholUnits: previousUnits,
    },
    changes: {
      alcoholicDrinks: month.alcoholicDrinks - previousDrinks,
      alcoholicDrinksFraction: changeFraction(
        month.alcoholicDrinks,
        previousDrinks,
      ),
      alcoholUnits: month.alcoholUnits - previousUnits,
      alcoholUnitsFraction: changeFraction(month.alcoholUnits, previousUnits),
    },
    beerSinceNewYear: {
      span: beerSpan,
      kcal: beer,
      bodyWeightKg: bodyWeightKgOf(beer),
    },
    weightImpact: alcoholWeightImpact({ date, days }),
  };
}

export function lastAlcoholicDrinkIn(
  days: readonly DayLog[],
): CalendarDate | null {
  return (
    [...days]
      .filter((day) => day.drinks.some(containsAlcohol))
      .sort((left, right) => compareCalendarDates(left.date, right.date))
      .at(-1)?.date ?? null
  );
}
