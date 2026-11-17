import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../../calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../../goals/goals.js";
import type { LoggedWeight } from "../../weight/logged-weight.js";
import { stateReached } from "./trait.js";
import { weightJourneyEnds, weightReading } from "./weight-trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const FIRST_DAY = unsafeCalendarDate(2025, 10, 20);

const REDEFINED_PLAN: Goals = {
  ...EMPTY_GOALS,
  planStartDate: unsafeCalendarDate(2026, 11, 14),
  planStartWeightKg: 101,
  targetWeightKg: 80,
  targetWeightDate: unsafeCalendarDate(2027, 11, 14),
};

function weighIn(daysBeforeSunday: number, weightKg: number): LoggedWeight {
  return { date: addDays(SUNDAY, -daysBeforeSunday), weightKg };
}

const FIRST_WEIGH_IN: LoggedWeight = { date: FIRST_DAY, weightKg: 111.5 };

describe("weightJourneyEnds", () => {
  it("starts from the plan start weight, or from the earliest weigh-in when that is further from the target", () => {
    expect(weightJourneyEnds([FIRST_WEIGH_IN], REDEFINED_PLAN)).toEqual({
      referenceKg: 111.5,
      targetKg: 80,
    });
    expect(
      weightJourneyEnds([{ date: FIRST_DAY, weightKg: 99 }], REDEFINED_PLAN),
    ).toEqual({ referenceKg: 101, targetKg: 80 });
  });

  it("works from the weigh-ins alone when the plan has no start weight", () => {
    expect(
      weightJourneyEnds([FIRST_WEIGH_IN], {
        ...EMPTY_GOALS,
        targetWeightKg: 80,
      }),
    ).toEqual({ referenceKg: 111.5, targetKg: 80 });
  });

  it("does not exist without a target or without a distance to cover", () => {
    expect(weightJourneyEnds([FIRST_WEIGH_IN], EMPTY_GOALS)).toBeNull();
    expect(
      weightJourneyEnds([], { ...EMPTY_GOALS, targetWeightKg: 80 }),
    ).toBeNull();
    expect(
      weightJourneyEnds([{ date: FIRST_DAY, weightKg: 80 }], {
        ...EMPTY_GOALS,
        targetWeightKg: 80,
      }),
    ).toBeNull();
  });
});

describe("weightReading", () => {
  it("measures the kilograms covered by the mean of the week against one third and two thirds of the journey", () => {
    const weights = [FIRST_WEIGH_IN, weighIn(6, 101.4), weighIn(0, 100.6)];

    const reading = weightReading(weights, REDEFINED_PLAN, SUNDAY);

    expect(reading.kind).toBe("measured");
    expect(reading.value).toBeCloseTo(10.5, 6);
    expect(reading.lower).toBeCloseTo(10.5, 6);
    expect(reading.upper).toBeCloseTo(21, 6);
  });

  it("does not fall back when the plan start is redefined", () => {
    const weights = [FIRST_WEIGH_IN, weighIn(0, 101)];
    const earlierPlan: Goals = {
      ...REDEFINED_PLAN,
      planStartDate: FIRST_DAY,
      planStartWeightKg: 111.5,
    };

    expect(weightReading(weights, REDEFINED_PLAN, SUNDAY)).toEqual(
      weightReading(weights, earlierPlan, SUNDAY),
    );
  });

  it("stays lean within the target band, which is the target plus one third of the journey", () => {
    const atTarget = weightReading(
      [FIRST_WEIGH_IN, weighIn(0, 80)],
      REDEFINED_PLAN,
      SUNDAY,
    );
    const insideBand = weightReading(
      [FIRST_WEIGH_IN, weighIn(0, 90.4)],
      REDEFINED_PLAN,
      SUNDAY,
    );
    const outsideBand = weightReading(
      [FIRST_WEIGH_IN, weighIn(0, 90.6)],
      REDEFINED_PLAN,
      SUNDAY,
    );
    const afterNewPlan = weightReading(
      [FIRST_WEIGH_IN, weighIn(0, 81)],
      {
        ...REDEFINED_PLAN,
        planStartDate: SUNDAY,
        planStartWeightKg: 81,
      },
      SUNDAY,
    );

    expect(stateReached("weight", atTarget)).toBe(2);
    expect(stateReached("weight", insideBand)).toBe(2);
    expect(stateReached("weight", outsideBand)).toBe(1);
    expect(stateReached("weight", afterNewPlan)).toBe(2);
  });

  it("moves the thresholds with a new target", () => {
    const reading = weightReading(
      [FIRST_WEIGH_IN, weighIn(0, 100)],
      { ...REDEFINED_PLAN, targetWeightKg: 90.5 },
      SUNDAY,
    );

    expect(reading.lower).toBeCloseTo(7, 6);
    expect(reading.upper).toBeCloseTo(14, 6);
  });

  it("measures a journey upward the same way", () => {
    const reading = weightReading(
      [{ date: FIRST_DAY, weightKg: 60 }, weighIn(0, 66)],
      { ...EMPTY_GOALS, targetWeightKg: 69 },
      SUNDAY,
    );

    expect(reading.value).toBeCloseTo(6, 6);
    expect(stateReached("weight", reading)).toBe(2);
  });

  it("has no data without a weigh-in in the week that ended", () => {
    const reading = weightReading(
      [FIRST_WEIGH_IN, weighIn(7, 101)],
      REDEFINED_PLAN,
      SUNDAY,
    );

    expect(reading.kind).toBe("no_data");
  });

  it("has no target without a target weight", () => {
    expect(
      weightReading([FIRST_WEIGH_IN, weighIn(0, 101)], EMPTY_GOALS, SUNDAY)
        .kind,
    ).toBe("no_target");
  });
});
