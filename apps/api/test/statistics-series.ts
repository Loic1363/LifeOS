import { unsafeCalendarDate } from "../src/domain/calendar/calendar-date.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../src/domain/numbers/seeded-random.js";
import type {
  DailySeries,
  DailyValues,
  StatisticsSources,
} from "../src/domain/statistics/daily-values.js";
import type { SeriesLink } from "../src/domain/statistics/series-links.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "../src/domain/statistics/statistic-series.js";
import {
  type StatisticsPeriod,
  periodEndingOn,
} from "../src/domain/statistics/statistics-period.js";

export const TUESDAY_15_DECEMBER = unsafeCalendarDate(2026, 12, 15);

export const NO_SOURCES: StatisticsSources = {
  days: [],
  sleeps: [],
  summaries: [],
  activities: [],
  gymDays: [],
  viewings: [],
  videos: [],
  books: [],
  newWordDays: [],
};

export function seriesWith(
  days: number,
  values: Partial<Record<StatisticSeriesKey, DailyValues>> = {},
): DailySeries {
  return Object.fromEntries(
    STATISTIC_SERIES_KEYS.map((key) => [
      key,
      values[key] ?? Array.from({ length: days }, () => null),
    ]),
  ) as unknown as DailySeries;
}

export function periodOf({ mood }: DailySeries): StatisticsPeriod {
  return periodEndingOn(TUESDAY_15_DECEMBER, mood.length);
}

export function noise(random: SeededRandom, days: number): readonly number[] {
  return Array.from({ length: days }, () => random.between(-1, 1));
}

export interface DrinksAndNights {
  readonly drinks: DailyValues;
  readonly sleepScore: DailyValues;
}

export function drinksLoweringTheNextNight(
  days: number,
  seed = 11,
): DrinksAndNights {
  const random = createSeededRandom(seed);
  const drinks = Array.from({ length: days }, () =>
    random.chance(0.4) ? random.integer(1, 5) : 0,
  );
  const sleepScore = drinks.map((_, day) =>
    Math.round(80 - 5 * (drinks[day - 1] ?? 0) + random.between(-5, 5)),
  );
  return { drinks, sleepScore };
}

export function testLink(changes: Partial<SeriesLink> = {}): SeriesLink {
  return {
    first: "alcoholicDrinks",
    second: "sleepScore",
    lagDays: 1,
    delay: "nextNight",
    direction: "opposite",
    strength: "clear",
    coefficient: -0.5,
    days: 80,
    ...changes,
  };
}
