import {
  type InsightUnit,
  formatInsightValue,
} from "../insights/insight-values.js";
import { roundTo } from "../numbers/rounding.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

export type SeriesSide = "high" | "low";

export interface SeriesWording {
  readonly high: string;
  readonly low: string;
  readonly plural: boolean;
  readonly amountOf: (value: number) => string;
  readonly readingOf: (value: number) => string;
}

const HIGHEST_SCORE = 5;
const AVERAGE_DECIMALS = 1;

function shortNumber(value: number): string {
  return String(roundTo(value, AVERAGE_DECIMALS));
}

function formatted(unit: InsightUnit): (value: number) => string {
  return (value) => formatInsightValue(value, unit);
}

function named(
  name: string,
  high: string,
  low: string,
  amountOf: (value: number) => string,
): SeriesWording {
  return {
    high,
    low,
    plural: false,
    amountOf,
    readingOf: (value) => `${name} ${amountOf(value)}`,
  };
}

function amountOfSomething(
  something: string,
  amountOf: (value: number) => string,
): SeriesWording {
  return {
    high: `more ${something}`,
    low: `less ${something}`,
    plural: false,
    amountOf,
    readingOf: (value) =>
      value === 0 ? `no ${something}` : `${amountOf(value)} of ${something}`,
  };
}

export function countText(count: number, one: string, several: string): string {
  const shown = roundTo(count, AVERAGE_DECIMALS);
  return `${String(shown)} ${shown === 1 ? one : several}`;
}

function counted(one: string, several: string): SeriesWording {
  return {
    high: `more ${several}`,
    low: `fewer ${several}`,
    plural: true,
    amountOf: shortNumber,
    readingOf: (value) =>
      value === 0 ? `no ${several}` : countText(value, one, several),
  };
}

const outOfFive = (value: number): string =>
  `${shortNumber(value)} of ${String(HIGHEST_SCORE)}`;

export const SERIES_WORDING: Readonly<
  Record<StatisticSeriesKey, SeriesWording>
> = {
  weight: named(
    "weight",
    "a higher weight",
    "a lower weight",
    (value) => `${shortNumber(value)} kg`,
  ),
  sleepScore: named(
    "sleep score",
    "a higher sleep score",
    "a lower sleep score",
    formatted("score"),
  ),
  sleepDuration: {
    ...amountOfSomething("sleep", formatted("duration")),
    high: "a longer night",
    low: "a shorter night",
  },
  deepSleep: amountOfSomething("deep sleep", formatted("duration")),
  lightSleep: amountOfSomething("light sleep", formatted("duration")),
  remSleep: amountOfSomething("REM sleep", formatted("duration")),
  awakeTime: {
    ...amountOfSomething("time awake", formatted("duration")),
    high: "more time awake in the night",
    low: "less time awake in the night",
    readingOf: (value) =>
      value === 0
        ? "no time awake"
        : `${formatInsightValue(value, "duration")} awake`,
  },
  steps: {
    ...counted("step", "steps"),
    amountOf: formatted("steps"),
    readingOf: formatted("steps"),
  },
  runningDistance: amountOfSomething("running", formatted("distance")),
  restingHeartRate: named(
    "resting heart rate",
    "a higher resting heart rate",
    "a lower resting heart rate",
    formatted("heartRate"),
  ),
  stress: named("stress", "higher stress", "lower stress", formatted("score")),
  bodyBattery: named(
    "Body Battery",
    "a higher Body Battery",
    "a lower Body Battery",
    formatted("score"),
  ),
  alcoholicDrinks: counted("alcoholic drink", "alcoholic drinks"),
  coffee: counted("coffee", "coffees"),
  water: amountOfSomething("water", formatted("volume")),
  outings: counted("outing", "outings"),
  mood: named("mood", "a better mood", "a lower mood", outOfFive),
  energy: named("energy", "more energy", "less energy", outOfFive),
  gymSets: counted("gym set", "gym sets"),
  englishTime: amountOfSomething("English", formatted("duration")),
  pagesRead: counted("page read", "pages read"),
  newWords: counted("new word", "new words"),
};
