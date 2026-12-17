import { isGymSession } from "../gym/gym-session.js";
import type { DailySeries } from "./daily-values.js";
import {
  STATISTIC_SERIES,
  type StatisticArea,
  type StatisticSeriesKey,
  areLinkedByConstruction,
} from "./statistic-series.js";
import type { LagDays } from "./series-links.js";

export const HABIT_KEYS = [
  "anyAlcoholicDrink",
  "severalAlcoholicDrinks",
  "severalCoffees",
  "manySteps",
  "run",
  "gymSession",
  "outing",
  "englishTime",
  "pagesRead",
  "shortNight",
] as const;

export type HabitKey = (typeof HABIT_KEYS)[number];

export type HabitDays = readonly (boolean | null)[];

export interface HabitDefinition {
  readonly series: StatisticSeriesKey;
  readonly holds: (value: number) => boolean;
  readonly name: string;
  readonly plural: boolean;
}

const SEVERAL_ALCOHOLIC_DRINKS = 3;
const SEVERAL_COFFEES = 2;
const MANY_STEPS = 10_000;
const SHORT_NIGHT_SECONDS = 6 * 60 * 60;

const isAny = (value: number): boolean => value > 0;

export const HABITS: Readonly<Record<HabitKey, HabitDefinition>> = {
  anyAlcoholicDrink: {
    series: "alcoholicDrinks",
    holds: isAny,
    name: "any alcoholic drink",
    plural: false,
  },
  severalAlcoholicDrinks: {
    series: "alcoholicDrinks",
    holds: (drinks) => drinks >= SEVERAL_ALCOHOLIC_DRINKS,
    name: "3 or more alcoholic drinks",
    plural: true,
  },
  severalCoffees: {
    series: "coffee",
    holds: (cups) => cups >= SEVERAL_COFFEES,
    name: "2 or more coffees",
    plural: true,
  },
  manySteps: {
    series: "steps",
    holds: (steps) => steps >= MANY_STEPS,
    name: "10,000 steps or more",
    plural: true,
  },
  run: {
    series: "runningDistance",
    holds: isAny,
    name: "a run",
    plural: false,
  },
  gymSession: {
    series: "gymSets",
    holds: isGymSession,
    name: "a gym session",
    plural: false,
  },
  outing: {
    series: "outings",
    holds: isAny,
    name: "an outing",
    plural: false,
  },
  englishTime: {
    series: "englishTime",
    holds: isAny,
    name: "English time",
    plural: false,
  },
  pagesRead: {
    series: "pagesRead",
    holds: isAny,
    name: "pages read",
    plural: true,
  },
  shortNight: {
    series: "sleepDuration",
    holds: (seconds) => seconds < SHORT_NIGHT_SECONDS,
    name: "a night under 6 hours",
    plural: false,
  },
};

export function habitArea(habit: HabitKey): StatisticArea {
  return STATISTIC_SERIES[HABITS[habit].series].area;
}

export function habitDays(habit: HabitKey, series: DailySeries): HabitDays {
  const { series: key, holds } = HABITS[habit];
  return series[key].map((value) => (value === null ? null : holds(value)));
}

export function isMeasuredTogether(
  first: StatisticSeriesKey,
  second: StatisticSeriesKey,
): boolean {
  return first === second || areLinkedByConstruction(first, second);
}

export function isHabitMeasuredWith(
  habit: HabitKey,
  measure: StatisticSeriesKey,
): boolean {
  return isMeasuredTogether(HABITS[habit].series, measure);
}

export function lagAfterHabit(habit: HabitKey): LagDays {
  return STATISTIC_SERIES[HABITS[habit].series].ofTheNight ? 0 : 1;
}
