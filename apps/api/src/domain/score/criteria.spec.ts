import { describe, expect, it } from "vitest";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import { drinkingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import type { WeightPlan } from "../weight/weight-plan.js";
import {
  type AlcoholGoals,
  alcoholCriterion,
  alcoholDaysFrom,
} from "./alcohol-criterion.js";
import { runningCriterion, runningTargetKm } from "./running-criterion.js";
import { isWithin, scoreWindowEndingOn } from "./score-window.js";
import { sleepCriterion } from "./sleep-criterion.js";
import { weightCriterion, weightsFrom } from "./weight-criterion.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const WINDOW = scoreWindowEndingOn(FRIDAY);
const FIRST_DAY = addDays(FRIDAY, -29);
const DAY_BEFORE = addDays(FRIDAY, -30);

describe("the window of a score", () => {
  it("covers the 30 days ending on the date", () => {
    expect(formatCalendarDate(WINDOW.from)).toBe("2026-10-15");
    expect(formatCalendarDate(WINDOW.to)).toBe("2026-11-13");
  });

  it("holds its first and last day, not the days around", () => {
    expect(isWithin(FIRST_DAY, WINDOW)).toBe(true);
    expect(isWithin(FRIDAY, WINDOW)).toBe(true);
    expect(isWithin(DAY_BEFORE, WINDOW)).toBe(false);
    expect(isWithin(addDays(FRIDAY, 1), WINDOW)).toBe(false);
  });
});

describe("the sleep criterion", () => {
  it("scores nothing without a night", () => {
    expect(sleepCriterion([], WINDOW)).toEqual({
      key: "sleep",
      points: 0,
      maximum: 70,
      inputs: { nights: 0, averageScore: null },
    });
  });

  it("gives the average sleep score of the nights as a share of its 70 points", () => {
    const criterion = sleepCriterion(
      [
        testSleep(FRIDAY, { score: 80 }),
        testSleep(addDays(FRIDAY, -1), { score: 71 }),
        testSleep(addDays(FRIDAY, -2), { score: 74 }),
      ],
      WINDOW,
    );

    expect(criterion.points).toBeCloseTo(52.5, 10);
    expect(criterion.inputs).toEqual({ nights: 3, averageScore: 75 });
  });

  it("reaches its maximum with perfect nights and never passes it", () => {
    expect(
      sleepCriterion([testSleep(FRIDAY, { score: 100 })], WINDOW).points,
    ).toBe(70);
    expect(
      sleepCriterion([testSleep(FRIDAY, { score: 140 })], WINDOW).points,
    ).toBe(70);
  });

  it("counts the first night of the window and ignores the nights outside", () => {
    const criterion = sleepCriterion(
      [
        testSleep(FIRST_DAY, { score: 60 }),
        testSleep(DAY_BEFORE, { score: 100 }),
        testSleep(addDays(FRIDAY, 1), { score: 100 }),
      ],
      WINDOW,
    );

    expect(criterion.points).toBeCloseTo(42, 10);
    expect(criterion.inputs.nights).toBe(1);
  });

  it("ignores the nights without a score", () => {
    const criterion = sleepCriterion(
      [
        { ...testSleep(FRIDAY), score: null },
        testSleep(addDays(FRIDAY, -1), { score: 90 }),
      ],
      WINDOW,
    );

    expect(criterion.inputs).toEqual({ nights: 1, averageScore: 90 });
  });
});

describe("the alcohol criterion", () => {
  const WEEK_41_MONDAY = unsafeCalendarDate(2026, 10, 5);
  const WEEK_42_MONDAY = unsafeCalendarDate(2026, 10, 12);
  const WEEK_43_MONDAY = unsafeCalendarDate(2026, 10, 19);
  const WEEK_44_MONDAY = unsafeCalendarDate(2026, 10, 26);
  const WEEK_45_MONDAY = unsafeCalendarDate(2026, 11, 2);
  const WEEK_46_MONDAY = unsafeCalendarDate(2026, 11, 9);
  const NO_GOALS: AlcoholGoals = {
    weeklyDrinkLimit: null,
    weeklyAlcoholFreeDays: null,
  };
  const GOALS: AlcoholGoals = { weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 5 };

  function everyDay(
    from: CalendarDate,
    to: CalendarDate,
    drinksOn: Readonly<Record<string, number>> = {},
  ): readonly DayLog[] {
    return Array.from({ length: daysBetween(from, to) + 1 }, (_, index) => {
      const date = addDays(from, index);
      const drinks = drinksOn[formatCalendarDate(date)];
      return drinks === undefined ? soberDay(date) : drinkingDay(date, drinks);
    });
  }

  it("scores nothing without a logged day, against the default goals", () => {
    expect(alcoholCriterion([], WINDOW, NO_GOALS)).toEqual({
      key: "alcohol",
      points: 0,
      maximum: 70,
      inputs: {
        weeks: 0,
        daysElapsed: 0,
        alcoholFreeDays: 0,
        alcoholFreeDaysPerWeek: null,
        alcoholFreeDaysTarget: 5,
        weeklyDrinkLimit: 7,
        weeksWithinLimit: 0,
        comparedWeeks: 0,
        weeksNotAbovePrevious: 0,
      },
    });
    expect(alcoholCriterion([emptyDayLog(FRIDAY)], WINDOW, GOALS).points).toBe(
      0,
    );
  });

  it("starts loading its days a week before the first week of the window", () => {
    expect(formatCalendarDate(alcoholDaysFrom(WINDOW))).toBe("2026-10-05");
  });

  it("reaches its maximum with sober weeks and never passes it", () => {
    const criterion = alcoholCriterion(
      everyDay(WEEK_41_MONDAY, FRIDAY),
      WINDOW,
      GOALS,
    );

    expect(criterion.points).toBe(70);
    expect(criterion.inputs).toEqual({
      weeks: 5,
      daysElapsed: 33,
      alcoholFreeDays: 33,
      alcoholFreeDaysPerWeek: 7,
      alcoholFreeDaysTarget: 5,
      weeklyDrinkLimit: 7,
      weeksWithinLimit: 5,
      comparedWeeks: 5,
      weeksNotAbovePrevious: 5,
    });
  });

  const MIXED_WEEKS = everyDay(WEEK_41_MONDAY, FRIDAY, {
    "2026-10-13": 1,
    "2026-10-16": 1,
    "2026-10-31": 8,
    "2026-11-06": 1,
    "2026-11-07": 1,
    "2026-11-08": 1,
    "2026-11-10": 1,
  });

  it("gives 35 points for the alcohol-free days, 21 for the weeks within the limit and 14 for the weeks not above the previous one", () => {
    const criterion = alcoholCriterion(MIXED_WEEKS, WINDOW, {
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 7,
    });

    expect(criterion.inputs).toEqual({
      weeks: 5,
      daysElapsed: 33,
      alcoholFreeDays: 26,
      alcoholFreeDaysPerWeek: (26 * 7) / 33,
      alcoholFreeDaysTarget: 7,
      weeklyDrinkLimit: 7,
      weeksWithinLimit: 4,
      comparedWeeks: 5,
      weeksNotAbovePrevious: 3,
    });
    expect(criterion.points).toBeCloseTo(
      (35 * 26) / 33 + (21 * 4) / 5 + (14 * 3) / 5,
      10,
    );
  });

  it("caps the alcohol-free days at their target", () => {
    const criterion = alcoholCriterion(MIXED_WEEKS, WINDOW, GOALS);

    expect(criterion.inputs.alcoholFreeDaysPerWeek).toBeGreaterThan(5);
    expect(criterion.points).toBeCloseTo(35 + 16.8 + 8.4, 10);
  });

  it("gives the full 35 points with a target of zero days", () => {
    const drinkingEveryDay = Object.fromEntries(
      everyDay(WEEK_41_MONDAY, FRIDAY).map((day) => [
        formatCalendarDate(day.date),
        1,
      ]),
    );
    const criterion = alcoholCriterion(
      everyDay(WEEK_41_MONDAY, FRIDAY, drinkingEveryDay),
      WINDOW,
      { weeklyDrinkLimit: 7, weeklyAlcoholFreeDays: 0 },
    );

    expect(criterion.inputs.alcoholFreeDays).toBe(0);
    expect(criterion.points).toBeCloseTo(35 + 21 + 14, 10);
  });

  it("pools the alcohol-free days over the days elapsed, so a week in progress does not lower the score", () => {
    const monday = WEEK_46_MONDAY;
    const tuesdaysAndFridays = Object.fromEntries(
      everyDay(addDays(monday, -42), monday)
        .filter((day) =>
          [1, 4].includes((daysBetween(monday, day.date) % 7) + 7),
        )
        .map((day) => [formatCalendarDate(day.date), 1]),
    );
    const criterion = alcoholCriterion(
      everyDay(addDays(monday, -42), monday, tuesdaysAndFridays),
      scoreWindowEndingOn(monday),
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 6,
      daysElapsed: 36,
      alcoholFreeDays: 26,
      weeksWithinLimit: 6,
      comparedWeeks: 6,
      weeksNotAbovePrevious: 6,
    });
    expect(criterion.inputs.alcoholFreeDaysPerWeek).toBeCloseTo(
      (26 * 7) / 36,
      10,
    );
    expect(criterion.points).toBeCloseTo(70, 10);
  });

  it("does not count an unlogged day as alcohol-free", () => {
    const criterion = alcoholCriterion(
      [
        soberDay(WEEK_45_MONDAY),
        soberDay(addDays(WEEK_45_MONDAY, 1)),
        soberDay(addDays(WEEK_45_MONDAY, 2)),
        emptyDayLog(addDays(WEEK_45_MONDAY, 3)),
      ],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 1,
      daysElapsed: 7,
      alcoholFreeDays: 3,
      alcoholFreeDaysPerWeek: 3,
    });
    expect(criterion.points).toBeCloseTo((35 * 3) / 5 + 21, 10);
  });

  it("keeps a week exactly at the limit within it, and a week just above out of it", () => {
    const atTheLimit = alcoholCriterion(
      [drinkingDay(WEEK_45_MONDAY, 7)],
      WINDOW,
      GOALS,
    );
    const above = alcoholCriterion(
      [drinkingDay(WEEK_45_MONDAY, 8)],
      WINDOW,
      GOALS,
    );

    expect(atTheLimit.inputs.weeksWithinLimit).toBe(1);
    expect(above.inputs.weeksWithinLimit).toBe(0);
    expect(atTheLimit.points - above.points).toBeCloseTo(21, 10);
  });

  it("accepts a limit of zero drinks", () => {
    const zero: AlcoholGoals = {
      weeklyDrinkLimit: 0,
      weeklyAlcoholFreeDays: 5,
    };

    expect(
      alcoholCriterion([soberDay(FRIDAY)], WINDOW, zero).inputs
        .weeksWithinLimit,
    ).toBe(1);
    expect(
      alcoholCriterion([drinkingDay(FRIDAY)], WINDOW, zero).inputs
        .weeksWithinLimit,
    ).toBe(0);
  });

  it("counts a week with as many drinks as the previous one, not a week with one more", () => {
    const equal = alcoholCriterion(
      [drinkingDay(WEEK_44_MONDAY, 3), drinkingDay(WEEK_45_MONDAY, 3)],
      WINDOW,
      GOALS,
    );
    const oneMore = alcoholCriterion(
      [drinkingDay(WEEK_44_MONDAY, 3), drinkingDay(WEEK_45_MONDAY, 4)],
      WINDOW,
      GOALS,
    );

    expect(equal.inputs).toMatchObject({
      weeks: 2,
      comparedWeeks: 1,
      weeksNotAbovePrevious: 1,
    });
    expect(oneMore.inputs).toMatchObject({
      weeks: 2,
      comparedWeeks: 1,
      weeksNotAbovePrevious: 0,
    });
    expect(equal.points - oneMore.points).toBeCloseTo(14, 10);
  });

  it("compares the week in progress with the same days of the previous week", () => {
    const criterion = alcoholCriterion(
      [
        drinkingDay(addDays(WEEK_45_MONDAY, 1), 1),
        drinkingDay(addDays(WEEK_45_MONDAY, 5), 5),
        drinkingDay(addDays(WEEK_46_MONDAY, 1), 2),
      ],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 2,
      comparedWeeks: 1,
      weeksNotAbovePrevious: 0,
    });
  });

  it("leaves a week out of the comparison when its previous week has no logged day, with 0 of the 14 points when none is comparable", () => {
    const criterion = alcoholCriterion(
      [soberDay(WEEK_43_MONDAY), soberDay(FRIDAY)],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 2,
      weeksWithinLimit: 2,
      comparedWeeks: 0,
      weeksNotAbovePrevious: 0,
    });
    expect(criterion.points).toBeCloseTo((35 * (2 * 7)) / 12 / 5 + 21, 10);
  });

  it("compares the first week of the window with the week before it", () => {
    const criterion = alcoholCriterion(
      [drinkingDay(WEEK_41_MONDAY, 2), drinkingDay(WEEK_42_MONDAY, 3)],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 1,
      comparedWeeks: 1,
      weeksNotAbovePrevious: 0,
    });
  });

  it("counts the drinks of a whole ISO week, also before the window", () => {
    const criterion = alcoholCriterion(
      [drinkingDay(WEEK_42_MONDAY, 8), soberDay(FIRST_DAY)],
      WINDOW,
      GOALS,
    );

    expect(isWithin(WEEK_42_MONDAY, WINDOW)).toBe(false);
    expect(criterion.inputs).toMatchObject({
      weeks: 1,
      daysElapsed: 7,
      alcoholFreeDays: 1,
      weeksWithinLimit: 0,
    });
  });

  it("never counts the days after the date", () => {
    const criterion = alcoholCriterion(
      [soberDay(FRIDAY), drinkingDay(addDays(FRIDAY, 1), 20)],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 1,
      daysElapsed: 5,
      alcoholFreeDays: 1,
      weeksWithinLimit: 1,
    });
  });

  it("leaves the weeks without a logged day out of every count", () => {
    const criterion = alcoholCriterion(
      [soberDay(FRIDAY), soberDay(FIRST_DAY)],
      WINDOW,
      GOALS,
    );

    expect(criterion.inputs).toMatchObject({
      weeks: 2,
      daysElapsed: 12,
      weeksWithinLimit: 2,
    });
  });
});

describe("the running criterion", () => {
  it("scores nothing without a run", () => {
    expect(runningCriterion([], WINDOW, 20)).toEqual({
      key: "running",
      points: 0,
      maximum: 65,
      inputs: {
        distanceKm: 0,
        runs: 0,
        weeklyGoalKm: 20,
        targetKm: (20 * 30) / 7,
      },
    });
  });

  it("asks for the weekly goal over 30 days, or for 40 km without a goal", () => {
    expect(runningTargetKm(21)).toBe(90);
    expect(runningTargetKm(null)).toBe(40);
  });

  it("gives the part of the target that was run", () => {
    const criterion = runningCriterion(
      [
        testActivity(1, FRIDAY, { distanceM: 20000 }),
        testActivity(2, FIRST_DAY, { distanceM: 25000 }),
      ],
      WINDOW,
      21,
    );

    expect(criterion.points).toBeCloseTo(32.5, 10);
    expect(criterion.inputs).toEqual({
      distanceKm: 45,
      runs: 2,
      weeklyGoalKm: 21,
      targetKm: 90,
    });
  });

  it("reaches its maximum at the target and never passes it", () => {
    const atTarget = [testActivity(1, FRIDAY, { distanceM: 90000 })];
    const beyond = [testActivity(1, FRIDAY, { distanceM: 150000 })];

    expect(runningCriterion(atTarget, WINDOW, 21).points).toBe(65);
    expect(runningCriterion(beyond, WINDOW, 21).points).toBe(65);
  });

  it("measures against 40 km without a goal", () => {
    const tenKilometres = [testActivity(1, FRIDAY, { distanceM: 10000 })];
    const fortyKilometres = [testActivity(1, FRIDAY, { distanceM: 40000 })];

    expect(runningCriterion(tenKilometres, WINDOW, null).points).toBeCloseTo(
      16.25,
      10,
    );
    expect(runningCriterion(fortyKilometres, WINDOW, null).points).toBe(65);
  });

  it("only counts the runs of the window", () => {
    const criterion = runningCriterion(
      [
        testActivity(1, DAY_BEFORE, { distanceM: 30000 }),
        testActivity(2, addDays(FRIDAY, 1), { distanceM: 30000 }),
        testActivity(3, FRIDAY, { typeKey: "cycling", distanceM: 30000 }),
        testActivity(4, FRIDAY, { typeKey: "trail_running", distanceM: 4000 }),
      ],
      WINDOW,
      null,
    );

    expect(criterion.inputs.distanceKm).toBe(4);
    expect(criterion.inputs.runs).toBe(1);
    expect(criterion.points).toBeCloseTo(6.5, 10);
  });

  it("is complete with a goal of zero kilometres", () => {
    expect(runningCriterion([], WINDOW, 0).points).toBe(65);
  });
});

describe("the weight criterion", () => {
  const plan: WeightPlan = {
    startDate: addDays(FRIDAY, -100),
    startWeightKg: 101,
    targetDate: addDays(FRIDAY, 100),
    targetWeightKg: 80,
  };

  function weightsEndingAt(
    latestKg: number,
    kgPerDay: number,
    lastOffset = 0,
  ): readonly LoggedWeight[] {
    return Array.from({ length: 14 }, (_, index) => {
      const offset = lastOffset - 26 + index * 2;
      return {
        date: addDays(FRIDAY, offset),
        weightKg: latestKg + kgPerDay * (offset - lastOffset),
      };
    });
  }

  it.each([
    [90, -0.1, "on_track", 65],
    [85, -0.05, "faster_than_planned", 52],
    [96, -0.2, "catching_up", 45.5],
    [90, -0.05, "slowing_down", 32.5],
    [96, -0.05, "behind_plan", 19.5],
  ] as const)(
    "reads %f kg changing by %f kg a day as %s and gives %f points",
    (latestKg, kgPerDay, headline, points) => {
      const criterion = weightCriterion(
        weightsEndingAt(latestKg, kgPerDay),
        WINDOW,
        plan,
      );

      expect(criterion).toEqual({
        key: "weight",
        points,
        maximum: 65,
        inputs: { headline, weightKg: latestKg, weightDate: FRIDAY },
      });
    },
  );

  it("scores nothing while the weights are too few for a trend", () => {
    const criterion = weightCriterion(
      [{ date: FRIDAY, weightKg: 90 }],
      WINDOW,
      plan,
    );

    expect(criterion.points).toBe(0);
    expect(criterion.inputs.headline).toBe("not_enough_data");
  });

  it("scores nothing without a plan", () => {
    const criterion = weightCriterion(weightsEndingAt(90, -0.1), WINDOW, null);

    expect(criterion.points).toBe(0);
    expect(criterion.inputs).toEqual({
      headline: null,
      weightKg: 90,
      weightDate: FRIDAY,
    });
  });

  it("scores nothing without a weight in the window", () => {
    const criterion = weightCriterion(
      weightsEndingAt(90, -0.1, -30),
      WINDOW,
      plan,
    );

    expect(criterion).toEqual({
      key: "weight",
      points: 0,
      maximum: 65,
      inputs: { headline: null, weightKg: null, weightDate: null },
    });
  });

  it("reads the latest weight of the window with the weights logged before the window", () => {
    const weights = weightsEndingAt(90, -0.1, -29);
    const criterion = weightCriterion(weights, WINDOW, {
      ...plan,
      startDate: addDays(plan.startDate, -29),
      targetDate: addDays(plan.targetDate, -29),
    });

    expect(criterion.points).toBe(65);
    expect(criterion.inputs.weightDate).toEqual(FIRST_DAY);
    expect(formatCalendarDate(weightsFrom(WINDOW))).toBe(
      formatCalendarDate(addDays(FIRST_DAY, -27)),
    );
  });

  it("ignores the weights logged after the date", () => {
    const criterion = weightCriterion(
      [
        ...weightsEndingAt(90, -0.1),
        { date: addDays(FRIDAY, 1), weightKg: 99 },
      ],
      WINDOW,
      plan,
    );

    expect(criterion.points).toBe(65);
    expect(criterion.inputs.weightKg).toBe(90);
  });
});
