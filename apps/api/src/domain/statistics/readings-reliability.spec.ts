import { describe, expect, it } from "vitest";
import {
  TUESDAY_15_DECEMBER,
  drinksLoweringTheNextNight,
  noise,
  periodOf,
  seriesWith,
} from "../../../test/statistics-series.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../numbers/seeded-random.js";
import { aftermathOf } from "./aftermath.js";
import { BEST_DAY_MEASURES, bestDaysOf } from "./best-days.js";
import type { DailySeries, DailyValues } from "./daily-values.js";
import { driversOf } from "./drivers.js";
import type { Difference } from "./group-comparison.js";
import { HABIT_KEYS, type HabitKey } from "./habits.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import { periodEndingOn, weekdayAt } from "./statistics-period.js";

const DAYS = 120;
const EVERY_DAY = Array.from({ length: DAYS }, (_, day) => day);
const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);
const FRIDAY = 5;

type Differences = readonly (Difference | null)[];

function driversLines(
  measure: StatisticSeriesKey,
  series: DailySeries,
): Differences {
  return driversOf(
    periodOf(series),
    measure,
    series,
    EMPTY_GOALS,
    "en",
  ).habits.map(({ difference }) => difference);
}

function aftermathLines(
  trigger: HabitKey,
  outcomes: readonly StatisticSeriesKey[],
  series: DailySeries,
): Differences {
  return aftermathOf(
    periodOf(series),
    trigger,
    outcomes,
    series,
    "en",
  ).rows.flatMap(({ cells }) => cells.map(({ difference }) => difference));
}

function clearLines(lines: Differences): number {
  return lines.filter((difference) => difference?.clear === true).length;
}

function comparedLines(lines: Differences): number {
  return lines.filter((difference) => difference !== null).length;
}

function expectNothingClear(lines: Differences): void {
  expect(comparedLines(lines)).toBeGreaterThan(0);
  expect(clearLines(lines)).toBe(0);
}

const isWeekend = (day: number) => weekdayAt(PERIOD, day) >= FRIDAY;

function moreOftenWhen(
  random: SeededRandom,
  shareOn: (day: number) => number,
  amount: number,
): DailyValues {
  return EVERY_DAY.map((day) => (random.chance(shareOn(day)) ? amount : 0));
}

function withNoise(
  random: SeededRandom,
  valueOn: (day: number) => number,
  size: number,
): DailyValues {
  const rest = noise(random, DAYS);
  return EVERY_DAY.map((day) => valueOn(day) + size * (rest[day] ?? 0));
}

describe("a series that only has a slow trend", () => {
  const random = createSeededRandom(21);
  const later = (day: number) => 0.05 + (0.7 * day) / DAYS;
  const habits = {
    alcoholicDrinks: moreOftenWhen(random, later, 2),
    runningDistance: moreOftenWhen(random, later, 5000),
    englishTime: moreOftenWhen(random, later, 1500),
  };
  const shapes = {
    straight: (day: number) => 104 - 0.027 * day,
    curved: (day: number) => 100.6 + 3.2 * (1 - day / DAYS) ** 1.15,
  };

  it.each(Object.entries(shapes))(
    "gives no clear line in any tab: %s",
    (_, trend) => {
      const series = seriesWith(DAYS, {
        ...habits,
        weight: withNoise(random, trend, 0.3),
        mood: withNoise(random, (day) => 2 + (2 * day) / DAYS, 0.8),
      });

      expectNothingClear(driversLines("weight", series));
      expectNothingClear(
        aftermathLines("anyAlcoholicDrink", ["weight"], series),
      );
      expectNothingClear(
        bestDaysOf(PERIOD, "mood", series, "en").series.map(
          ({ difference }) => difference,
        ),
      );
    },
  );
});

describe("a series that only has a weekday habit", () => {
  const random = createSeededRandom(22);
  const series = seriesWith(DAYS, {
    alcoholicDrinks: moreOftenWhen(
      random,
      (day) => (isWeekend(day) ? 0.8 : 0.1),
      3,
    ),
    outings: moreOftenWhen(random, (day) => (isWeekend(day) ? 0.7 : 0.1), 1),
    steps: withNoise(random, (day) => (isWeekend(day) ? 14_000 : 8000), 1500),
    mood: withNoise(random, (day) => (isWeekend(day) ? 4 : 2.6), 0.6),
  });

  it("gives no clear line in any tab", () => {
    expectNothingClear(driversLines("mood", series));
    expectNothingClear(
      aftermathLines("anyAlcoholicDrink", ["mood", "steps"], series),
    );
    expectNothingClear(
      bestDaysOf(PERIOD, "mood", series, "en").series.map(
        ({ difference }) => difference,
      ),
    );
  });
});

describe("a real link of the size of the demo data", () => {
  const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);
  const random = createSeededRandom(23);
  const series = seriesWith(DAYS, {
    alcoholicDrinks: drinks,
    sleepScore,
    energy: withNoise(
      random,
      (day) => ((drinks[day - 1] ?? 0) > 0 ? 2.4 : 3.8),
      1,
    ),
  });

  it("is found in Drivers", () => {
    for (const measure of ["sleepScore", "energy"] as const) {
      const { habits } = driversOf(PERIOD, measure, series, EMPTY_GOALS, "en");
      const drink = habits.find(({ habit }) => habit === "anyAlcoholicDrink");

      expect(drink?.difference?.clear).toBe(true);
      expect(drink?.difference?.value).toBeLessThan(0);
    }
  });

  it("is found in Best days", () => {
    const { series: lines } = bestDaysOf(PERIOD, "energy", series, "en");

    expect(
      lines.find(({ key }) => key === "alcoholicDrinks")?.difference,
    ).toMatchObject({ clear: true });
  });

  it("is found in Aftermath, and fades where it ends", () => {
    const { rows, sentence } = aftermathOf(
      PERIOD,
      "anyAlcoholicDrink",
      ["sleepScore", "energy"],
      series,
      "en",
    );

    expect(
      rows.map(({ cells }) =>
        cells.map(({ difference }) => difference?.clear ?? null).slice(0, 3),
      ),
    ).toEqual([
      [true, false, false],
      [false, true, false],
    ]);
    expect(sentence).toBe(
      "Clear after any alcoholic drink: a lower sleep score until the night that follows and less energy until the next day.",
    );
  });
});

function unlinkedSeries(random: SeededRandom, days: number): DailySeries {
  const daily = (valueOfADay: () => number) =>
    Array.from({ length: days }, valueOfADay);
  return seriesWith(days, {
    alcoholicDrinks: daily(() =>
      random.chance(0.3) ? random.integer(1, 5) : 0,
    ),
    coffee: daily(() => random.integer(0, 3)),
    steps: daily(() => random.integer(4000, 16_000)),
    gymSets: daily(() => (random.chance(0.35) ? 12 : 0)),
    outings: daily(() => (random.chance(0.25) ? 1 : 0)),
    englishTime: daily(() => (random.chance(0.3) ? 1500 : 0)),
    pagesRead: daily(() => (random.chance(0.45) ? 10 : 0)),
    sleepScore: daily(() => random.integer(55, 90)),
    restingHeartRate: daily(() => random.integer(52, 62)),
    mood: daily(() => random.integer(2, 5)),
    energy: daily(() => random.integer(2, 5)),
  });
}

describe("random series without any link", () => {
  const TRIALS = 10;

  it.each([21, 60, 120])(
    "show a clear line in one view in ten at most, over %i days",
    (days) => {
      const views = Array.from({ length: TRIALS }, (_, seed) => {
        const random = createSeededRandom(1000 + seed);
        const series = unlinkedSeries(random, days);
        return [
          driversLines("mood", series),
          driversLines("sleepScore", series),
          ...BEST_DAY_MEASURES.map((measure) =>
            bestDaysOf(periodOf(series), measure, series, "en").series.map(
              ({ difference }) => difference,
            ),
          ),
          aftermathLines(
            random.pick(HABIT_KEYS),
            ["sleepScore", "restingHeartRate", "energy", "mood"],
            series,
          ),
        ];
      })
        .flat()
        .filter((lines) => comparedLines(lines) > 0);
      const lines = views.flat();

      expect(clearLines(lines) / comparedLines(lines)).toBeLessThanOrEqual(
        0.02,
      );
      expect(
        views.filter((view) => clearLines(view) > 0).length / views.length,
      ).toBeLessThanOrEqual(0.1);
    },
  );
});
