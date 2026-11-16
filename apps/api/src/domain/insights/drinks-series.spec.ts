import { describe, expect, it } from "vitest";
import { drinkingDay, soberDay } from "../../../test/score-days.js";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import { isoWeekOf, isoWeekStart } from "../calendar/iso-week.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import type { DrinkServing } from "../day/drink-serving.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import { weeklyProgress } from "../goals/weekly-progress.js";
import {
  coffeeValues,
  waterValues,
  weeklyDrinkValues,
} from "./drinks-series.js";

const SATURDAY_31_OCTOBER = unsafeCalendarDate(2026, 10, 31);
const MONDAY_2_NOVEMBER = unsafeCalendarDate(2026, 11, 2);
const MONDAY_9_NOVEMBER = unsafeCalendarDate(2026, 11, 9);
const TUESDAY_10_NOVEMBER = unsafeCalendarDate(2026, 11, 10);
const WEDNESDAY_11_NOVEMBER = unsafeCalendarDate(2026, 11, 11);

const WEEK_44 = isoWeekOf(SATURDAY_31_OCTOBER);
const WEEK_45 = isoWeekOf(MONDAY_2_NOVEMBER);
const WEEK_46 = isoWeekOf(MONDAY_9_NOVEMBER);

const WATER: DrinkServing = {
  type: "water",
  sizeMl: 250,
  quantity: 3,
  abvPercent: null,
};
const COFFEE: DrinkServing = {
  type: "coffee",
  sizeMl: null,
  quantity: 2,
  abvPercent: null,
};

const DAYS: readonly DayLog[] = [
  drinkingDay(SATURDAY_31_OCTOBER, 3),
  soberDay(MONDAY_9_NOVEMBER),
  drinkingDay(TUESDAY_10_NOVEMBER, 2),
  emptyDayLog(WEDNESDAY_11_NOVEMBER),
];

describe("weeklyDrinkValues", () => {
  const values = weeklyDrinkValues(DAYS, [WEEK_44, WEEK_45, WEEK_46]);

  it("skips a week without a logged day", () => {
    expect(values.drinks.map((week) => week.date)).toEqual([
      isoWeekStart(WEEK_44),
      MONDAY_9_NOVEMBER,
    ]);
  });

  it("adds the alcoholic drinks of the week, a logged day without one counting zero", () => {
    expect(values.drinks.map((week) => week.value)).toEqual([3, 2]);
  });

  it("counts the logged days without alcohol", () => {
    expect(values.alcoholFreeDays.map((week) => week.value)).toEqual([0, 1]);
  });

  it("gives the figures the weekly chart shows", () => {
    const charted = [WEEK_44, WEEK_46].map((week) =>
      weeklyProgress({
        week,
        days: DAYS,
        weightBeforeDays: null,
        goals: EMPTY_GOALS,
      }),
    );

    expect(values.drinks.map((week) => week.value)).toEqual(
      charted.map((week) => week.alcohol.drinks),
    );
    expect(values.alcoholFreeDays.map((week) => week.value)).toEqual(
      charted.map((week) => week.alcohol.alcoholFreeDays),
    );
    expect(values.energy.map((week) => week.value)).toEqual(
      charted.map((week) => week.drinksEnergy.alcoholicKcal),
    );
    expect(values.energy[0]?.value).toBeGreaterThan(0);
  });
});

describe("waterValues and coffeeValues", () => {
  const days: readonly DayLog[] = [
    { ...soberDay(MONDAY_9_NOVEMBER), drinks: [WATER, COFFEE] },
    soberDay(TUESDAY_10_NOVEMBER),
    emptyDayLog(WEDNESDAY_11_NOVEMBER),
  ];

  it("counts zero on a logged day without the drink and skips an unlogged day", () => {
    expect(waterValues(days)).toEqual([
      { date: MONDAY_9_NOVEMBER, value: 750 },
      { date: TUESDAY_10_NOVEMBER, value: 0 },
    ]);
    expect(coffeeValues(days)).toEqual([
      { date: MONDAY_9_NOVEMBER, value: 2 },
      { date: TUESDAY_10_NOVEMBER, value: 0 },
    ]);
  });
});
