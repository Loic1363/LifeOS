import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import { EMPTY_GOALS, type Goals } from "./goals.js";
import { weeklyProgress } from "./weekly-progress.js";

const WEEK = { year: 2026, week: 46 };

function date(text: string): CalendarDate {
  const result = parseCalendarDate(text);
  if (!result.ok) {
    throw new Error(`${text} is not a date`);
  }
  return result.value;
}

function dayWithWeight(text: string, weightKg: number): DayLog {
  return { ...emptyDayLog(date(text)), weightKg };
}

function dayWithEstimate(text: string, weightKg: number): DayLog {
  return { ...emptyDayLog(date(text)), weightKg, weightEstimated: true };
}

function dayWithBeers(text: string, quantity: number): DayLog {
  return {
    ...emptyDayLog(date(text)),
    drinks: [{ type: "beer", sizeMl: 500, quantity, abvPercent: 5 }],
  };
}

function dayWithSodaAndWine(text: string): DayLog {
  return {
    ...emptyDayLog(date(text)),
    drinks: [
      { type: "soda", sizeMl: 330, quantity: 2, abvPercent: null },
      { type: "wine", sizeMl: 125, quantity: 1, abvPercent: 12 },
    ],
  };
}

function progress(
  days: readonly DayLog[],
  weightBeforeDays: number | null = null,
  goals: Goals = EMPTY_GOALS,
) {
  return weeklyProgress({ week: WEEK, days, weightBeforeDays, goals });
}

describe("the week a progress covers", () => {
  it("runs from Monday to Sunday", () => {
    const result = progress([]);

    expect(formatCalendarDate(result.from)).toBe("2026-11-09");
    expect(formatCalendarDate(result.to)).toBe("2026-11-15");
    expect(result.week).toEqual(WEEK);
  });

  it("ignores the days that fall outside the week", () => {
    const result = progress([
      dayWithBeers("2026-11-08", 2),
      dayWithBeers("2026-11-09", 1),
      dayWithBeers("2026-11-16", 4),
    ]);

    expect(result.alcohol.unitsUsed).toBeCloseTo(1.9725, 9);
    expect(result.loggedDays).toBe(1);
  });
});

describe("the logged days of a week", () => {
  it("counts only the days that hold something", () => {
    const result = progress([
      emptyDayLog(date("2026-11-09")),
      dayWithWeight("2026-11-10", 82),
      dayWithBeers("2026-11-11", 1),
    ]);

    expect(result.loggedDays).toBe(2);
  });

  it("is zero for a week nothing was written in", () => {
    expect(progress([]).loggedDays).toBe(0);
  });

  it("is at most seven", () => {
    const days = [
      "2026-11-09",
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
      "2026-11-13",
      "2026-11-14",
      "2026-11-15",
    ].map((text) => dayWithWeight(text, 80));

    expect(progress(days).loggedDays).toBe(7);
  });
});

describe("the alcohol of a week", () => {
  it("adds up the units of every day of the week", () => {
    const result = progress([
      dayWithBeers("2026-11-09", 2),
      dayWithBeers("2026-11-13", 3),
    ]);

    expect(result.alcohol.unitsUsed).toBeCloseTo(9.8625, 9);
  });

  it("is zero without a drink", () => {
    expect(progress([]).alcohol.unitsUsed).toBe(0);
  });

  it("counts one drink per alcoholic serving, whatever its size", () => {
    const { alcohol } = progress([
      dayWithBeers("2026-11-09", 2),
      dayWithSodaAndWine("2026-11-10"),
      {
        ...emptyDayLog(date("2026-11-11")),
        drinks: [{ type: "beer", sizeMl: 330, quantity: 1, abvPercent: 5 }],
      },
    ]);

    expect(alcohol.drinks).toBe(4);
    expect(alcohol.beerMl).toBe(1330);
  });

  it("says nothing about a limit or a target when none is set", () => {
    const { alcohol } = progress([dayWithBeers("2026-11-09", 2)]);

    expect(alcohol.drinks).toBe(2);
    expect(alcohol.limitDrinks).toBeNull();
    expect(alcohol.overLimit).toBeNull();
    expect(alcohol.alcoholFreeDaysTarget).toBeNull();
  });

  it("is within a limit it has not passed", () => {
    const result = progress([dayWithBeers("2026-11-09", 2)], null, {
      ...EMPTY_GOALS,
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
    });

    expect(result.alcohol.limitDrinks).toBe(7);
    expect(result.alcohol.overLimit).toBe(false);
    expect(result.alcohol.alcoholFreeDaysTarget).toBe(5);
  });

  it("reports going over the limit", () => {
    const result = progress([dayWithBeers("2026-11-09", 8)], null, {
      ...EMPTY_GOALS,
      weeklyDrinkLimit: 7,
    });

    expect(result.alcohol.drinks).toBe(8);
    expect(result.alcohol.overLimit).toBe(true);
  });

  it("is not over a limit it reaches exactly", () => {
    const atLimit = progress([dayWithBeers("2026-11-09", 7)], null, {
      ...EMPTY_GOALS,
      weeklyDrinkLimit: 7,
    });
    const atZero = progress([], null, { ...EMPTY_GOALS, weeklyDrinkLimit: 0 });

    expect(atLimit.alcohol.overLimit).toBe(false);
    expect(atZero.alcohol.overLimit).toBe(false);
  });

  it("counts the logged days without alcohol as alcohol-free", () => {
    const { alcohol } = progress([
      dayWithWeight("2026-11-09", 82),
      dayWithBeers("2026-11-10", 1),
      emptyDayLog(date("2026-11-11")),
      {
        ...emptyDayLog(date("2026-11-12")),
        drinks: [{ type: "soda", sizeMl: 330, quantity: 1, abvPercent: null }],
      },
    ]);

    expect(alcohol.alcoholFreeDays).toBe(2);
  });

  it("counts the alcohol-free weeks in a row through this week", () => {
    const { alcohol } = progress([
      dayWithBeers("2026-10-25", 1),
      dayWithWeight("2026-10-28", 82),
      dayWithWeight("2026-11-04", 82),
      dayWithWeight("2026-11-10", 82),
    ]);

    expect(alcohol.alcoholFreeWeeksInARow).toBe(3);
  });

  it("has no alcohol-free week in a row after a drink this week", () => {
    const { alcohol } = progress([
      dayWithWeight("2026-11-04", 82),
      dayWithBeers("2026-11-10", 1),
    ]);

    expect(alcohol.alcoholFreeWeeksInARow).toBe(0);
  });
});

describe("the weight of a week", () => {
  it("compares the last weight of the week with the last weight before it", () => {
    const result = progress(
      [dayWithWeight("2026-11-10", 82.5), dayWithWeight("2026-11-14", 81.9)],
      83.2,
    );

    expect(result.weight.startWeightKg).toBe(83.2);
    expect(result.weight.endWeightKg).toBe(81.9);
    expect(result.weight.changeKg).toBeCloseTo(-1.3, 9);
  });

  it("takes the latest weight of the week whatever the order of the days", () => {
    const result = progress(
      [dayWithWeight("2026-11-14", 81.9), dayWithWeight("2026-11-10", 82.5)],
      83,
    );

    expect(result.weight.endWeightKg).toBe(81.9);
  });

  it("says nothing about a change without a weight before the week", () => {
    const result = progress([dayWithWeight("2026-11-10", 82.5)], null);

    expect(result.weight.startWeightKg).toBeNull();
    expect(result.weight.endWeightKg).toBe(82.5);
    expect(result.weight.changeKg).toBeNull();
  });

  it("says nothing about a change without a weight inside the week", () => {
    const result = progress([dayWithBeers("2026-11-10", 1)], 83.2);

    expect(result.weight.endWeightKg).toBeNull();
    expect(result.weight.changeKg).toBeNull();
  });

  it("compares the change with the weekly target", () => {
    const result = progress([dayWithWeight("2026-11-14", 82.2)], 83, {
      ...EMPTY_GOALS,
      weeklyWeightChangeKg: -0.5,
    });

    expect(result.weight.changeKg).toBeCloseTo(-0.8, 9);
    expect(result.weight.targetChangeKg).toBe(-0.5);
    expect(result.weight.differenceKg).toBeCloseTo(-0.3, 9);
  });

  it("says nothing about the difference without a target", () => {
    const result = progress([dayWithWeight("2026-11-14", 82.2)], 83);

    expect(result.weight.targetChangeKg).toBeNull();
    expect(result.weight.differenceKg).toBeNull();
  });

  it("says nothing about the difference without a change", () => {
    const result = progress([], 83, {
      ...EMPTY_GOALS,
      weeklyWeightChangeKg: -0.5,
    });

    expect(result.weight.differenceKg).toBeNull();
  });

  it("starts from the last weight of the earlier days when they are given", () => {
    const result = progress(
      [dayWithWeight("2026-11-07", 83), dayWithWeight("2026-11-14", 82)],
      84,
    );

    expect(result.weight.startWeightKg).toBe(83);
    expect(result.weight.changeKg).toBeCloseTo(-1, 9);
  });
});

describe("the estimated weights around a week", () => {
  it("starts from the last real weigh-in before the week, not from an estimate", () => {
    const result = progress([
      dayWithWeight("2026-11-05", 84),
      dayWithEstimate("2026-11-07", 83.6),
      dayWithEstimate("2026-11-08", 83.3),
      dayWithWeight("2026-11-12", 82.5),
    ]);

    expect(result.weight.startWeightKg).toBe(84);
    expect(result.weight.endWeightKg).toBe(82.5);
    expect(result.weight.changeKg).toBeCloseTo(-1.5, 9);
    expect(result.comparison.current.weightChangeKg).toBeCloseTo(-1.5, 9);
  });

  it("ends at the last real weigh-in of the week, not at a later estimate", () => {
    const result = progress(
      [dayWithWeight("2026-11-10", 82.5), dayWithEstimate("2026-11-13", 82.1)],
      83,
    );

    expect(result.weight.endWeightKg).toBe(82.5);
    expect(result.weight.changeKg).toBeCloseTo(-0.5, 9);
  });

  it("says nothing about a change in a week that only holds estimates", () => {
    const result = progress(
      [
        dayWithEstimate("2026-11-10", 82.5),
        dayWithEstimate("2026-11-11", 82.4),
      ],
      83,
    );

    expect(result.weight.startWeightKg).toBe(83);
    expect(result.weight.endWeightKg).toBeNull();
    expect(result.weight.changeKg).toBeNull();
    expect(result.comparison.current.weightChangeKg).toBeNull();
  });

  it("leaves the estimates out of the previous span as well", () => {
    const { comparison } = weeklyProgress({
      week: WEEK,
      days: [
        dayWithWeight("2026-11-03", 83.5),
        dayWithEstimate("2026-11-05", 83.2),
        dayWithEstimate("2026-11-08", 82.9),
        dayWithWeight("2026-11-10", 82.6),
      ],
      weightBeforeDays: 84,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-12"),
    });

    expect(comparison.previous.weightChangeKg).toBeCloseTo(-0.5, 9);
    expect(comparison.current.weightChangeKg).toBeCloseTo(-0.9, 9);
  });

  it("answers as before when no weight is estimated", () => {
    const real = [
      dayWithWeight("2026-11-07", 83),
      dayWithWeight("2026-11-10", 82.6),
      dayWithWeight("2026-11-14", 82),
    ];
    const withAnEstimate = [...real, dayWithEstimate("2026-11-08", 82.9)];

    expect(progress(withAnEstimate, 84).weight).toEqual(
      progress(real, 84).weight,
    );
    expect(progress(withAnEstimate, 84).comparison).toEqual(
      progress(real, 84).comparison,
    );
  });
});

describe("the energy of the drinks of a week", () => {
  it("adds up the kcal of the week and converts them into body weight", () => {
    const result = progress([
      dayWithBeers("2026-11-08", 5),
      dayWithBeers("2026-11-09", 2),
      dayWithBeers("2026-11-13", 3),
    ]);

    expect(result.drinksEnergy.kcal).toBeCloseTo(1075, 9);
    expect(result.drinksEnergy.bodyWeightKg).toBeCloseTo(1075 / 7700, 12);
  });

  it("separates the energy of alcohol from the energy of sugary drinks", () => {
    const { drinksEnergy } = progress([
      dayWithBeers("2026-11-09", 2),
      dayWithSodaAndWine("2026-11-10"),
    ]);

    expect(drinksEnergy.alcoholicKcal).toBeCloseTo(430 + 85, 9);
    expect(drinksEnergy.alcoholicBodyWeightKg).toBeCloseTo(515 / 7700, 12);
    expect(drinksEnergy.sugaryKcal).toBeCloseTo(279.84, 9);
    expect(drinksEnergy.kcal).toBeCloseTo(515 + 279.84, 9);
  });

  it("is zero without a drink", () => {
    expect(progress([]).drinksEnergy).toEqual({
      kcal: 0,
      bodyWeightKg: 0,
      alcoholicKcal: 0,
      alcoholicBodyWeightKg: 0,
      sugaryKcal: 0,
    });
  });
});

describe("the comparison with the previous week", () => {
  const TWO_WEEKS = [
    dayWithBeers("2026-11-03", 2),
    dayWithBeers("2026-11-07", 1),
    dayWithBeers("2026-11-09", 1),
    dayWithBeers("2026-11-13", 3),
  ];

  it("sets a complete week against the complete previous week", () => {
    const { comparison } = progress(TWO_WEEKS);

    expect(formatCalendarDate(comparison.from)).toBe("2026-11-09");
    expect(formatCalendarDate(comparison.to)).toBe("2026-11-15");
    expect(comparison.days).toBe(7);
    expect(comparison.complete).toBe(true);
    expect(comparison.previousWeek).toEqual({ year: 2026, week: 45 });
    expect(formatCalendarDate(comparison.previousFrom)).toBe("2026-11-02");
    expect(formatCalendarDate(comparison.previousTo)).toBe("2026-11-08");
    expect(comparison.current.alcoholUnits).toBeCloseTo(7.89, 9);
    expect(comparison.previous.alcoholUnits).toBeCloseTo(5.9175, 9);
    expect(comparison.changes.alcoholUnits).toBeCloseTo(1.9725, 9);
    expect(comparison.changes.alcoholUnitsFraction).toBeCloseTo(1 / 3, 9);
    expect(comparison.current.drinksKcal).toBeCloseTo(860, 9);
    expect(comparison.previous.drinksKcal).toBeCloseTo(645, 9);
    expect(comparison.changes.drinksKcal).toBeCloseTo(215, 9);
    expect(comparison.current.loggedDays).toBe(2);
    expect(comparison.previous.loggedDays).toBe(2);
    expect(comparison.changes.loggedDays).toBe(0);
    expect(comparison.current.drinks).toBe(4);
    expect(comparison.previous.drinks).toBe(3);
    expect(comparison.changes.drinks).toBe(1);
    expect(comparison.current.beerMl).toBe(2000);
    expect(comparison.current.alcoholicKcal).toBeCloseTo(860, 9);
    expect(comparison.changes.alcoholicKcal).toBeCloseTo(215, 9);
    expect(comparison.current.alcoholFreeDays).toBe(0);
  });

  it("sets Monday to a given day against Monday to the same weekday", () => {
    const { comparison, alcohol } = weeklyProgress({
      week: WEEK,
      days: TWO_WEEKS,
      weightBeforeDays: null,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-12"),
    });

    expect(formatCalendarDate(comparison.to)).toBe("2026-11-12");
    expect(formatCalendarDate(comparison.previousTo)).toBe("2026-11-05");
    expect(comparison.days).toBe(4);
    expect(comparison.complete).toBe(false);
    expect(comparison.current.alcoholUnits).toBeCloseTo(1.9725, 9);
    expect(comparison.previous.alcoholUnits).toBeCloseTo(3.945, 9);
    expect(comparison.changes.alcoholUnits).toBeCloseTo(-1.9725, 9);
    expect(comparison.changes.alcoholUnitsFraction).toBeCloseTo(-0.5, 9);
    expect(comparison.current.loggedDays).toBe(1);
    expect(comparison.previous.loggedDays).toBe(1);
    expect(comparison.current.drinks).toBe(1);
    expect(comparison.previous.drinks).toBe(2);
    expect(comparison.changes.drinks).toBe(-1);
    expect(alcohol.unitsUsed).toBeCloseTo(7.89, 9);
    expect(alcohol.drinks).toBe(4);
  });

  it("counts the alcohol-free days of the two spans", () => {
    const { comparison } = weeklyProgress({
      week: WEEK,
      days: [
        dayWithWeight("2026-11-02", 83),
        dayWithWeight("2026-11-03", 83),
        dayWithWeight("2026-11-06", 83),
        dayWithWeight("2026-11-09", 82),
        dayWithBeers("2026-11-10", 1),
        dayWithWeight("2026-11-13", 82),
      ],
      weightBeforeDays: null,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-12"),
    });

    expect(comparison.current.alcoholFreeDays).toBe(1);
    expect(comparison.previous.alcoholFreeDays).toBe(2);
  });

  it("compares the weight changes of the two spans", () => {
    const { comparison, weight } = weeklyProgress({
      week: WEEK,
      days: [
        dayWithWeight("2026-11-04", 83.5),
        dayWithWeight("2026-11-07", 83),
        dayWithWeight("2026-11-10", 82.6),
        dayWithWeight("2026-11-14", 82),
      ],
      weightBeforeDays: 84,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-12"),
    });

    expect(comparison.current.weightChangeKg).toBeCloseTo(-0.4, 9);
    expect(comparison.previous.weightChangeKg).toBeCloseTo(-0.5, 9);
    expect(comparison.changes.weightChangeKg).toBeCloseTo(0.1, 9);
    expect(weight.startWeightKg).toBe(83);
    expect(weight.endWeightKg).toBe(82);
  });

  it("gives no percentage against a previous week without alcohol", () => {
    const { comparison } = progress([dayWithBeers("2026-11-09", 1)]);

    expect(comparison.previous.alcoholUnits).toBe(0);
    expect(comparison.changes.alcoholUnits).toBeCloseTo(1.9725, 9);
    expect(comparison.changes.alcoholUnitsFraction).toBeNull();
  });

  it("gives no weight comparison when one of the two weeks has no change", () => {
    const { comparison } = progress([dayWithWeight("2026-11-10", 82.6)], 83);

    expect(comparison.current.weightChangeKg).toBeCloseTo(-0.4, 9);
    expect(comparison.previous.weightChangeKg).toBeNull();
    expect(comparison.changes.weightChangeKg).toBeNull();
  });

  it("covers the whole week when the given day is outside it", () => {
    const { comparison } = weeklyProgress({
      week: WEEK,
      days: [],
      weightBeforeDays: null,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-20"),
    });

    expect(comparison.days).toBe(7);
    expect(comparison.complete).toBe(true);
  });

  it("is complete when the given day is the Sunday", () => {
    const { comparison } = weeklyProgress({
      week: WEEK,
      days: [],
      weightBeforeDays: null,
      goals: EMPTY_GOALS,
      comparedThrough: date("2026-11-15"),
    });

    expect(comparison.complete).toBe(true);
  });

  it("reaches into the previous year", () => {
    const { comparison } = weeklyProgress({
      week: { year: 2027, week: 1 },
      days: [],
      weightBeforeDays: null,
      goals: EMPTY_GOALS,
    });

    expect(comparison.previousWeek).toEqual({ year: 2026, week: 53 });
    expect(formatCalendarDate(comparison.previousFrom)).toBe("2026-12-28");
  });
});
