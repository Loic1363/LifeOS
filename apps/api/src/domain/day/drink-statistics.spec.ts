import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import {
  alcoholWeightImpact,
  weightImpactStart,
} from "./alcohol-weight-impact.js";
import { type DayLog, emptyDayLog } from "./day-log.js";
import { alcoholicKcal } from "./day-totals.js";
import {
  beerKcal,
  drinkStatistics,
  isAlcoholFree,
  lastAlcoholicDrinkIn,
  monthToDate,
  previousMonthToDate,
  statisticsRange,
} from "./drink-statistics.js";
import type { DrinkServing } from "./drink-serving.js";

function date(text: string): CalendarDate {
  const result = parseCalendarDate(text);
  if (!result.ok) {
    throw new Error(`${text} is not a date`);
  }
  return result.value;
}

const BEER: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 1,
  abvPercent: 5,
};
const ALCOHOL_FREE_BEER: DrinkServing = { ...BEER, abvPercent: 0 };
const SODA: DrinkServing = {
  type: "soda",
  sizeMl: 330,
  quantity: 1,
  abvPercent: null,
};
const WATER: DrinkServing = {
  type: "water",
  sizeMl: 250,
  quantity: 4,
  abvPercent: null,
};

const BEER_UNITS = 1.9725;
const BEER_KCAL = 215;

function day(text: string, drinks: readonly DrinkServing[]): DayLog {
  return { ...emptyDayLog(date(text)), drinks };
}

function spanText(span: { from: CalendarDate; to: CalendarDate }) {
  return [formatCalendarDate(span.from), formatCalendarDate(span.to)];
}

describe("the compared months", () => {
  it("run from the first of the month to the day", () => {
    expect(spanText(monthToDate(date("2026-11-13")))).toEqual([
      "2026-11-01",
      "2026-11-13",
    ]);
  });

  it("compare like for like with the previous month", () => {
    expect(spanText(previousMonthToDate(date("2026-11-13")))).toEqual([
      "2026-10-01",
      "2026-10-13",
    ]);
  });

  it("clamp the previous month to its last day", () => {
    expect(spanText(previousMonthToDate(date("2026-03-31")))).toEqual([
      "2026-02-01",
      "2026-02-28",
    ]);
    expect(spanText(previousMonthToDate(date("2028-03-31")))).toEqual([
      "2028-02-01",
      "2028-02-29",
    ]);
  });

  it("reach back into December in January", () => {
    expect(spanText(previousMonthToDate(date("2027-01-10")))).toEqual([
      "2026-12-01",
      "2026-12-10",
    ]);
  });

  it("are covered, with the new year, by the range loaded", () => {
    expect(spanText(statisticsRange(date("2026-11-13")))).toEqual([
      "2026-01-01",
      "2026-11-13",
    ]);
    expect(spanText(statisticsRange(date("2027-01-10")))).toEqual([
      "2026-12-01",
      "2027-01-10",
    ]);
  });

  it("cover the days needed for the impact on weight", () => {
    for (const text of ["2026-11-13", "2027-01-10", "2026-03-01"]) {
      const day = date(text);
      expect(
        compareCalendarDates(statisticsRange(day).from, weightImpactStart(day)),
      ).toBeLessThanOrEqual(0);
    }
  });
});

describe("alcohol-free days", () => {
  it("are logged days without any alcohol", () => {
    expect(isAlcoholFree(day("2026-11-02", [WATER]))).toBe(true);
    expect(isAlcoholFree(day("2026-11-02", [WATER, BEER]))).toBe(false);
  });

  it("do not include days that were not logged", () => {
    expect(isAlcoholFree(emptyDayLog(date("2026-11-02")))).toBe(false);
  });

  it("include a day with an alcohol-free beer", () => {
    expect(isAlcoholFree(day("2026-11-02", [ALCOHOL_FREE_BEER]))).toBe(true);
  });
});

describe("energy from drinks", () => {
  it("counts only the servings that contain alcohol as alcoholic", () => {
    expect(alcoholicKcal([BEER, SODA, ALCOHOL_FREE_BEER])).toBe(BEER_KCAL);
  });

  it("counts every beer, alcohol-free or not, as beer", () => {
    expect(beerKcal([BEER, SODA, ALCOHOL_FREE_BEER])).toBe(2 * BEER_KCAL);
  });
});

describe("lastAlcoholicDrinkIn", () => {
  it("is the latest day with alcohol", () => {
    const days = [
      day("2026-11-07", [BEER]),
      day("2026-11-01", [BEER]),
      day("2026-11-09", [ALCOHOL_FREE_BEER]),
    ];
    const last = lastAlcoholicDrinkIn(days);
    expect(last === null ? null : formatCalendarDate(last)).toBe("2026-11-07");
  });

  it("is absent without alcohol", () => {
    expect(lastAlcoholicDrinkIn([day("2026-11-07", [WATER])])).toBeNull();
  });
});

describe("drinkStatistics", () => {
  const days = [
    day("2026-01-01", [BEER]),
    day("2026-10-03", [BEER, BEER]),
    day("2026-10-20", [BEER]),
    day("2026-11-01", [WATER]),
    day("2026-11-02", [BEER, SODA]),
    emptyDayLog(date("2026-11-03")),
    day("2026-11-04", [WATER, ALCOHOL_FREE_BEER]),
    day("2026-11-07", [WATER]),
  ];

  const statistics = drinkStatistics({
    date: date("2026-11-13"),
    days,
    lastAlcoholicDrinkDate: date("2026-11-02"),
  });

  it("counts the days since the last alcoholic drink", () => {
    expect(statistics.lastAlcoholicDrink?.daysSince).toBe(11);
    expect(
      drinkStatistics({
        date: date("2026-11-02"),
        days,
        lastAlcoholicDrinkDate: date("2026-11-02"),
      }).lastAlcoholicDrink?.daysSince,
    ).toBe(0);
  });

  it("has no last drink when none was ever logged", () => {
    expect(
      drinkStatistics({
        date: date("2026-11-13"),
        days: [],
        lastAlcoholicDrinkDate: null,
      }).lastAlcoholicDrink,
    ).toBeNull();
  });

  it("counts the alcohol-free logged days of the month, unlogged days left out", () => {
    expect(statistics.month.loggedDays).toBe(4);
    expect(statistics.month.alcoholFreeDays).toBe(3);
  });

  it("counts the drinks of the month and of the same days of the previous one", () => {
    expect(statistics.month.alcoholicDrinks).toBe(1);
    expect(statistics.previousMonth.alcoholicDrinks).toBe(2);
    expect(statistics.changes.alcoholicDrinks).toBe(-1);
    expect(statistics.changes.alcoholicDrinksFraction).toBeCloseTo(-0.5, 9);
  });

  it("sums the energy of the servings without alcohol apart", () => {
    expect(statistics.month.sugaryKcal).toBeCloseTo(139.92 + BEER_KCAL, 9);
    expect(statistics.month.sugaryBodyWeightKg).toBeCloseTo(
      (139.92 + BEER_KCAL) / 7700,
      12,
    );
  });

  it("sums the alcohol of the month and its energy", () => {
    expect(statistics.month.alcoholUnits).toBeCloseTo(BEER_UNITS, 9);
    expect(statistics.month.alcoholicKcal).toBe(BEER_KCAL);
    expect(statistics.month.alcoholicBodyWeightKg).toBeCloseTo(
      BEER_KCAL / 7700,
      12,
    );
  });

  it("compares the month like for like with the previous one", () => {
    expect(spanText(statistics.previousMonth.span)).toEqual([
      "2026-10-01",
      "2026-10-13",
    ]);
    expect(statistics.previousMonth.alcoholUnits).toBeCloseTo(
      2 * BEER_UNITS,
      9,
    );
    expect(statistics.changes.alcoholUnits).toBeCloseTo(-BEER_UNITS, 9);
    expect(statistics.changes.alcoholUnitsFraction).toBeCloseTo(-0.5, 9);
  });

  it("has no change fraction after a month without alcohol", () => {
    const result = drinkStatistics({
      date: date("2027-01-13"),
      days,
      lastAlcoholicDrinkDate: date("2026-11-02"),
    });
    expect(result.previousMonth.alcoholUnits).toBe(0);
    expect(result.changes.alcoholUnitsFraction).toBeNull();
    expect(result.previousMonth.alcoholicDrinks).toBe(0);
    expect(result.changes.alcoholicDrinksFraction).toBeNull();
  });

  it("carries the impact of alcohol on weight for the same day and days", () => {
    expect(statistics.weightImpact).toEqual(
      alcoholWeightImpact({ date: statistics.date, days }),
    );
  });

  it("sums the energy of beer since the first of January", () => {
    expect(spanText(statistics.beerSinceNewYear.span)).toEqual([
      "2026-01-01",
      "2026-11-13",
    ]);
    expect(statistics.beerSinceNewYear.kcal).toBe(6 * BEER_KCAL);
    expect(statistics.beerSinceNewYear.bodyWeightKg).toBeCloseTo(
      (6 * BEER_KCAL) / 7700,
      12,
    );
  });
});
