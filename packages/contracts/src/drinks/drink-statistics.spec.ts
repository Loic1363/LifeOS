import { describe, expect, it } from "vitest";
import { drinkStatisticsResponseSchema } from "./drink-statistics.js";

const STATISTICS = {
  date: "2026-11-13",
  lastAlcoholicDrink: { date: "2026-11-07", daysSince: 6 },
  month: {
    from: "2026-11-01",
    to: "2026-11-13",
    loggedDays: 13,
    alcoholFreeDays: 10,
    alcoholicDrinks: 4,
    alcoholUnits: 3.90555,
    alcoholicKcal: 777.62,
    alcoholicBodyWeightKg: 0.10099,
    sugaryKcal: 139.92,
    sugaryBodyWeightKg: 0.018171,
  },
  previousMonth: {
    from: "2026-10-01",
    to: "2026-10-13",
    alcoholicDrinks: 9,
    alcoholUnits: 8.1,
  },
  changes: {
    alcoholicDrinks: -5,
    alcoholicDrinksFraction: -0.555556,
    alcoholUnits: -4.19445,
    alcoholUnitsFraction: -0.517833,
  },
  beerSinceNewYear: {
    from: "2026-01-01",
    to: "2026-11-13",
    kcal: 16_340,
    bodyWeightKg: 2.122078,
  },
  weightImpact: {
    monthKg: 0.1,
    withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -1 },
    nextMonth: { kg: 0.4, days: 31 },
  },
};

describe("drinkStatisticsResponseSchema", () => {
  it("accepts the statistics of a day", () => {
    expect(drinkStatisticsResponseSchema.parse(STATISTICS)).toEqual(STATISTICS);
  });

  it("accepts a day without any alcoholic drink before it", () => {
    const statistics = {
      ...STATISTICS,
      lastAlcoholicDrink: null,
      changes: {
        alcoholicDrinks: 0,
        alcoholicDrinksFraction: null,
        alcoholUnits: 0,
        alcoholUnitsFraction: null,
      },
    };
    expect(drinkStatisticsResponseSchema.parse(statistics)).toEqual(statistics);
  });

  it("accepts an impact on weight without a weight change and without a projection", () => {
    const statistics = {
      ...STATISTICS,
      weightImpact: { monthKg: 0, withoutAlcohol: null, nextMonth: null },
    };
    expect(drinkStatisticsResponseSchema.parse(statistics)).toEqual(statistics);
  });

  it("refuses a next month that is not a calendar month", () => {
    expect(
      drinkStatisticsResponseSchema.safeParse({
        ...STATISTICS,
        weightImpact: {
          ...STATISTICS.weightImpact,
          nextMonth: { kg: 0.4, days: 32 },
        },
      }).success,
    ).toBe(false);
  });

  it("refuses a number of drinks that is not whole", () => {
    expect(
      drinkStatisticsResponseSchema.safeParse({
        ...STATISTICS,
        month: { ...STATISTICS.month, alcoholicDrinks: 3.5 },
      }).success,
    ).toBe(false);
  });

  it("refuses a negative number of days since the last drink", () => {
    expect(
      drinkStatisticsResponseSchema.safeParse({
        ...STATISTICS,
        lastAlcoholicDrink: { date: "2026-11-14", daysSince: -1 },
      }).success,
    ).toBe(false);
  });
});
