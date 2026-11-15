import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  corridorPosition,
  planStatus,
  requiredWeeklyPace,
} from "./plan-status.js";
import type { WeightPlan } from "./weight-plan.js";

const PLAN: WeightPlan = {
  startDate: unsafeCalendarDate(2026, 9, 1),
  startWeightKg: 101,
  targetDate: unsafeCalendarDate(2026, 10, 13),
  targetWeightKg: 80,
};

const GAIN_PLAN: WeightPlan = {
  ...PLAN,
  startWeightKg: 60,
  targetWeightKg: 70,
};

const HALFWAY = unsafeCalendarDate(2026, 9, 22);

describe("corridorPosition", () => {
  it("is inside between the two curves, bounds included", () => {
    expect(corridorPosition(PLAN, 90, 86.74, 94.26)).toBe("inside");
    expect(corridorPosition(PLAN, 86.74, 86.74, 94.26)).toBe("inside");
    expect(corridorPosition(PLAN, 94.26, 86.74, 94.26)).toBe("inside");
  });

  it("is ahead when losing faster than the fast curve", () => {
    expect(corridorPosition(PLAN, 86.73, 86.74, 94.26)).toBe("ahead");
  });

  it("is behind when losing slower than the slow curve", () => {
    expect(corridorPosition(PLAN, 94.27, 86.74, 94.26)).toBe("behind");
  });

  it("follows the direction of a plan that gains weight", () => {
    expect(corridorPosition(GAIN_PLAN, 67, 66.4, 63.6)).toBe("ahead");
    expect(corridorPosition(GAIN_PLAN, 63, 66.4, 63.6)).toBe("behind");
    expect(corridorPosition(GAIN_PLAN, 65, 66.4, 63.6)).toBe("inside");
  });
});

describe("requiredWeeklyPace", () => {
  it("spreads what is left over the weeks left until the target date", () => {
    expect(requiredWeeklyPace(PLAN, 90.5, HALFWAY)).toBeCloseTo(-3.5, 9);
  });

  it("counts part of a week", () => {
    expect(
      requiredWeeklyPace(PLAN, 81, unsafeCalendarDate(2026, 10, 12)),
    ).toBeCloseTo(-7, 9);
  });

  it("is positive when the plan gains weight", () => {
    expect(requiredWeeklyPace(GAIN_PLAN, 64, HALFWAY)).toBeCloseTo(2, 9);
  });

  it("is null on the target date and after it", () => {
    expect(requiredWeeklyPace(PLAN, 81, PLAN.targetDate)).toBeNull();
    expect(
      requiredWeeklyPace(PLAN, 81, unsafeCalendarDate(2026, 12, 1)),
    ).toBeNull();
  });
});

describe("planStatus", () => {
  it("places the latest weight in the corridor of its own date", () => {
    const status = planStatus(PLAN, { date: HALFWAY, weightKg: 90 }, HALFWAY);

    expect(status).toMatchObject({
      date: HALFWAY,
      weightKg: 90,
      position: "inside",
    });
    expect(status?.fastKg).toBeCloseTo(86.737247, 6);
    expect(status?.slowKg).toBeCloseTo(94.262753, 6);
    expect(status?.requiredKgPerWeek).toBeCloseTo(-10 / 3, 9);
  });

  it("measures the pace from today, not from the day of the weight", () => {
    const status = planStatus(
      PLAN,
      { date: HALFWAY, weightKg: 90 },
      unsafeCalendarDate(2026, 9, 29),
    );

    expect(status?.requiredKgPerWeek).toBeCloseTo(-5, 9);
  });

  it("reports ahead and behind", () => {
    expect(
      planStatus(PLAN, { date: HALFWAY, weightKg: 85 }, HALFWAY)?.position,
    ).toBe("ahead");
    expect(
      planStatus(PLAN, { date: HALFWAY, weightKg: 96 }, HALFWAY)?.position,
    ).toBe("behind");
  });

  it("compares with the target once the plan is over", () => {
    const after = unsafeCalendarDate(2026, 11, 1);

    expect(
      planStatus(PLAN, { date: after, weightKg: 82 }, after),
    ).toMatchObject({
      fastKg: 80,
      slowKg: 80,
      position: "behind",
      requiredKgPerWeek: null,
    });
    expect(
      planStatus(PLAN, { date: after, weightKg: 80 }, after)?.position,
    ).toBe("inside");
  });

  it("is null without a plan, without a weight, or before the plan starts", () => {
    expect(
      planStatus(null, { date: HALFWAY, weightKg: 90 }, HALFWAY),
    ).toBeNull();
    expect(planStatus(PLAN, null, HALFWAY)).toBeNull();
    expect(
      planStatus(
        PLAN,
        { date: unsafeCalendarDate(2026, 8, 31), weightKg: 102 },
        HALFWAY,
      ),
    ).toBeNull();
  });
});
