import { describe, expect, it } from "vitest";
import { seriesWith } from "../../../test/statistics-series.js";
import {
  HABITS,
  HABIT_KEYS,
  type HabitKey,
  habitDays,
  isHabitMeasuredWith,
  lagAfterHabit,
} from "./habits.js";
import type { StatisticSeriesKey } from "./statistic-series.js";

const HOUR = 3600;

describe("habitDays", () => {
  it.each<[HabitKey, readonly number[], readonly boolean[]]>([
    ["anyAlcoholicDrink", [0, 1, 3], [false, true, true]],
    ["severalAlcoholicDrinks", [0, 2, 3, 4], [false, false, true, true]],
    ["severalCoffees", [0, 1, 2], [false, false, true]],
    ["manySteps", [9999, 10_000, 14_000], [false, true, true]],
    ["run", [0, 5200], [false, true]],
    ["gymSession", [0, 12], [false, true]],
    ["outing", [0, 1], [false, true]],
    ["englishTime", [0, 60], [false, true]],
    ["pagesRead", [0, 1], [false, true]],
    [
      "shortNight",
      [5 * HOUR, 6 * HOUR - 1, 6 * HOUR, 8 * HOUR],
      [true, true, false, false],
    ],
  ])("says yes or no for %s at its limit", (habit, values, expected) => {
    const series = seriesWith(values.length, {
      [HABITS[habit].series]: values,
    });

    expect(habitDays(habit, series)).toEqual(expected);
  });

  it("stays unknown on a day without a value", () => {
    const series = seriesWith(3, { coffee: [null, 2, null] });

    expect(habitDays("severalCoffees", series)).toEqual([null, true, null]);
  });
});

describe("lagAfterHabit", () => {
  it("is one day for a habit of the day and none for a short night", () => {
    expect(HABIT_KEYS.filter((habit) => lagAfterHabit(habit) === 0)).toEqual([
      "shortNight",
    ]);
  });
});

describe("isHabitMeasuredWith", () => {
  const skippedFor = (key: StatisticSeriesKey) =>
    HABIT_KEYS.filter((habit) => isHabitMeasuredWith(habit, key));

  it("ties a habit to its own series and to those linked by construction", () => {
    expect(skippedFor("alcoholicDrinks")).toEqual([
      "anyAlcoholicDrink",
      "severalAlcoholicDrinks",
    ]);
    expect(skippedFor("steps")).toEqual(["manySteps", "run"]);
    expect(skippedFor("sleepScore")).toEqual(["shortNight"]);
    expect(skippedFor("bodyBattery")).toEqual([
      "manySteps",
      "run",
      "shortNight",
    ]);
    expect(skippedFor("mood")).toEqual([]);
  });
});
