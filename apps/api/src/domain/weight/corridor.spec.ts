import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  CORRIDOR_STEEPNESS,
  corridorAt,
  corridorOn,
  corridorPoints,
  elapsedFraction,
  fastCurve,
  slowCurve,
} from "./corridor.js";
import type { WeightPlan } from "./weight-plan.js";

const FROM_JOURNEY_START = { startWeightKg: 111.5, targetWeightKg: 80 };
const FROM_PLAN_START = { startWeightKg: 101, targetWeightKg: 80 };
const GAINING = { startWeightKg: 60, targetWeightKg: 70 };

const PLAN: WeightPlan = {
  startDate: unsafeCalendarDate(2026, 9, 1),
  startWeightKg: 101,
  targetDate: unsafeCalendarDate(2026, 10, 13),
  targetWeightKg: 80,
};

describe("the steepness of the corridor", () => {
  it("is 1.5", () => {
    expect(CORRIDOR_STEEPNESS).toBe(1.5);
  });
});

describe("the two curves of the corridor", () => {
  it.each([FROM_JOURNEY_START, FROM_PLAN_START, GAINING])(
    "start at the start weight and end at the target, %o",
    (ends) => {
      expect(fastCurve(ends, 0)).toBe(ends.startWeightKg);
      expect(slowCurve(ends, 0)).toBe(ends.startWeightKg);
      expect(fastCurve(ends, 1)).toBe(ends.targetWeightKg);
      expect(slowCurve(ends, 1)).toBe(ends.targetWeightKg);
    },
  );

  it("approach their ends without a jump", () => {
    expect(fastCurve(FROM_PLAN_START, 1e-9)).toBeCloseTo(101, 6);
    expect(slowCurve(FROM_PLAN_START, 1e-9)).toBeCloseTo(101, 6);
    expect(fastCurve(FROM_PLAN_START, 1 - 1e-9)).toBeCloseTo(80, 6);
    expect(slowCurve(FROM_PLAN_START, 1 - 1e-9)).toBeCloseTo(80, 6);
  });

  it("keep the fast curve strictly below the slow one inside the plan", () => {
    for (let step = 1; step < 1000; step += 1) {
      const elapsed = step / 1000;
      expect(fastCurve(FROM_JOURNEY_START, elapsed)).toBeLessThan(
        slowCurve(FROM_JOURNEY_START, elapsed),
      );
    }
  });

  it("both lose weight all the way", () => {
    for (let step = 1; step <= 1000; step += 1) {
      const before = (step - 1) / 1000;
      const after = step / 1000;
      expect(fastCurve(FROM_PLAN_START, after)).toBeLessThan(
        fastCurve(FROM_PLAN_START, before),
      );
      expect(slowCurve(FROM_PLAN_START, after)).toBeLessThan(
        slowCurve(FROM_PLAN_START, before),
      );
    }
  });

  it.each([
    [0.25, 98.820414, 107.383541],
    [0.5, 90.105871, 101.394129],
    [0.75, 84.116459, 92.679586],
  ])("from 111.5 to 80 kg at x = %f", (elapsed, fastKg, slowKg) => {
    expect(fastCurve(FROM_JOURNEY_START, elapsed)).toBeCloseTo(fastKg, 6);
    expect(slowCurve(FROM_JOURNEY_START, elapsed)).toBeCloseTo(slowKg, 6);
  });

  it.each([
    [0.25, 92.546943, 98.255694],
    [0.5, 86.737247, 94.262753],
    [0.75, 82.744306, 88.453057],
  ])("from 101 to 80 kg at x = %f", (elapsed, fastKg, slowKg) => {
    expect(fastCurve(FROM_PLAN_START, elapsed)).toBeCloseTo(fastKg, 6);
    expect(slowCurve(FROM_PLAN_START, elapsed)).toBeCloseTo(slowKg, 6);
  });

  it("mirror each other around the straight line", () => {
    expect(
      fastCurve(FROM_PLAN_START, 0.3) + slowCurve(FROM_PLAN_START, 0.7),
    ).toBeCloseTo(181, 9);
  });

  it("put the fast curve above the slow one when the plan gains weight", () => {
    expect(fastCurve(GAINING, 0.5)).toBeGreaterThan(slowCurve(GAINING, 0.5));
  });

  it("stay at the ends outside the plan", () => {
    expect(fastCurve(FROM_PLAN_START, -0.2)).toBe(101);
    expect(slowCurve(FROM_PLAN_START, 1.4)).toBe(80);
  });
});

describe("elapsedFraction", () => {
  it("is the share of the plan that has gone by", () => {
    expect(elapsedFraction(PLAN, unsafeCalendarDate(2026, 9, 1))).toBe(0);
    expect(elapsedFraction(PLAN, unsafeCalendarDate(2026, 9, 22))).toBe(0.5);
    expect(elapsedFraction(PLAN, unsafeCalendarDate(2026, 10, 13))).toBe(1);
  });

  it("stays between 0 and 1 outside the plan", () => {
    expect(elapsedFraction(PLAN, unsafeCalendarDate(2026, 8, 1))).toBe(0);
    expect(elapsedFraction(PLAN, unsafeCalendarDate(2027, 1, 1))).toBe(1);
  });
});

describe("corridorAt", () => {
  it("gives both curves and their average on a date", () => {
    const point = corridorAt(PLAN, unsafeCalendarDate(2026, 9, 22));

    expect(point.fastKg).toBeCloseTo(86.737247, 6);
    expect(point.slowKg).toBeCloseTo(94.262753, 6);
    expect(point.middleKg).toBeCloseTo(90.5, 9);
  });
});

describe("corridorPoints", () => {
  it("gives one point a week from the start date to the target date", () => {
    const points = corridorPoints(PLAN);

    expect(points.map((point) => formatCalendarDate(point.date))).toEqual([
      "2026-09-01",
      "2026-09-08",
      "2026-09-15",
      "2026-09-22",
      "2026-09-29",
      "2026-10-06",
      "2026-10-13",
    ]);
    expect(points[0]).toMatchObject({
      fastKg: 101,
      slowKg: 101,
      middleKg: 101,
    });
    expect(points.at(-1)).toMatchObject({
      fastKg: 80,
      slowKg: 80,
      middleKg: 80,
    });
  });

  it("ends on the target date when the plan is not a whole number of weeks", () => {
    const points = corridorPoints({
      ...PLAN,
      targetDate: unsafeCalendarDate(2026, 9, 18),
    });

    expect(points.map((point) => formatCalendarDate(point.date))).toEqual([
      "2026-09-01",
      "2026-09-08",
      "2026-09-15",
      "2026-09-18",
    ]);
    expect(points.at(-1)?.fastKg).toBe(80);
  });

  it("is empty when the target date is not after the start date", () => {
    expect(corridorPoints({ ...PLAN, targetDate: PLAN.startDate })).toEqual([]);
  });
});

describe("corridorOn", () => {
  it("gives the corridor on a day after the plan start", () => {
    const point = corridorOn(PLAN, unsafeCalendarDate(2026, 9, 22));

    expect(point?.fastKg).toBeCloseTo(86.737247, 6);
    expect(point?.slowKg).toBeCloseTo(94.262753, 6);
  });

  it("is absent on the plan start and before it", () => {
    expect(corridorOn(PLAN, PLAN.startDate)).toBeNull();
    expect(corridorOn(PLAN, unsafeCalendarDate(2026, 8, 31))).toBeNull();
  });
});
