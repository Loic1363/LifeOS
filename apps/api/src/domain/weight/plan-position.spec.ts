import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  PLAN_POSITION_TOLERANCE_DAYS,
  daysFromTargetDate,
  planPosition,
} from "./plan-position.js";
import type { WeightTrend } from "./trend.js";
import type { WeightPlan } from "./weight-plan.js";

const TARGET_DATE = unsafeCalendarDate(2027, 11, 13);

const PLAN: WeightPlan = {
  startDate: unsafeCalendarDate(2026, 11, 13),
  startWeightKg: 101,
  targetDate: TARGET_DATE,
  targetWeightKg: 80,
};

const TREND: WeightTrend = {
  window: {
    from: unsafeCalendarDate(2026, 10, 17),
    to: unsafeCalendarDate(2026, 11, 13),
  },
  weightCount: 14,
  kgPerDay: -0.1,
  fittedLatestKg: 100,
};

const arrivingAfter = (days: number) =>
  planPosition(PLAN, TREND, addDays(TARGET_DATE, days));

describe("planPosition", () => {
  it("uses a tolerance of 14 days around the target date", () => {
    expect(PLAN_POSITION_TOLERANCE_DAYS).toBe(14);
  });

  it("is ahead when the projected date is more than 14 days early", () => {
    expect(arrivingAfter(-15)).toBe("ahead");
    expect(arrivingAfter(-200)).toBe("ahead");
  });

  it("is on track within 14 days of the target date, both ends included", () => {
    expect(arrivingAfter(-14)).toBe("on_track");
    expect(arrivingAfter(0)).toBe("on_track");
    expect(arrivingAfter(14)).toBe("on_track");
  });

  it("is behind when the projected date is more than 14 days late", () => {
    expect(arrivingAfter(15)).toBe("behind");
  });

  it("is behind when the trend never reaches the target", () => {
    expect(planPosition(PLAN, TREND, null)).toBe("behind");
  });

  it("is no trend without a trend", () => {
    expect(planPosition(PLAN, null, null)).toBe("no_trend");
  });

  it("is absent without a plan", () => {
    expect(planPosition(null, TREND, TARGET_DATE)).toBeNull();
    expect(planPosition(null, null, null)).toBeNull();
  });
});

describe("daysFromTargetDate", () => {
  it("counts the days from the target date to the projected date", () => {
    expect(daysFromTargetDate(PLAN, addDays(TARGET_DATE, -200))).toBe(-200);
    expect(daysFromTargetDate(PLAN, addDays(TARGET_DATE, 9))).toBe(9);
  });

  it("is absent without a plan or a projected date", () => {
    expect(daysFromTargetDate(null, TARGET_DATE)).toBeNull();
    expect(daysFromTargetDate(PLAN, null)).toBeNull();
  });
});
