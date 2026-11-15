import { describe, expect, it } from "vitest";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { weightForecast } from "./forecast.js";
import type { LoggedWeight } from "./logged-weight.js";
import type { WeightPlan } from "./weight-plan.js";

const LATEST = unsafeCalendarDate(2026, 11, 13);

const PLAN: WeightPlan = {
  startDate: LATEST,
  startWeightKg: 100,
  targetDate: unsafeCalendarDate(2027, 11, 13),
  targetWeightKg: 80,
};

function weightsChangingBy(kgPerDay: number): readonly LoggedWeight[] {
  return Array.from({ length: 14 }, (_, index) => {
    const offset = -26 + index * 2;
    return { date: addDays(LATEST, offset), weightKg: 100 + kgPerDay * offset };
  });
}

describe("weightForecast", () => {
  it("projects an early arrival and reports it as ahead", () => {
    const forecast = weightForecast(
      weightsChangingBy(-0.1),
      PLAN,
      PLAN.targetWeightKg,
    );
    expect(forecast.kgPerWeek).toBeCloseTo(-0.7, 10);
    expect(
      forecast.projectedDate === null
        ? null
        : formatCalendarDate(forecast.projectedDate),
    ).toBe("2027-06-01");
    expect(forecast.daysFromTargetDate).toBe(-165);
    expect(forecast.position).toBe("ahead");
    expect(forecast.points.at(-1)?.weightKg).toBeCloseTo(80, 10);
  });

  it("is behind when the weight goes away from the target", () => {
    const forecast = weightForecast(
      weightsChangingBy(0.1),
      PLAN,
      PLAN.targetWeightKg,
    );
    expect(forecast.kgPerWeek).toBeCloseTo(0.7, 10);
    expect(forecast.projectedDate).toBeNull();
    expect(forecast.daysFromTargetDate).toBeNull();
    expect(forecast.position).toBe("behind");
  });

  it("has no trend, no projection and no points with too few weights", () => {
    expect(weightForecast(weightsChangingBy(-0.1).slice(-3), PLAN, 80)).toEqual(
      {
        position: "no_trend",
        kgPerWeek: null,
        projectedDate: null,
        daysFromTargetDate: null,
        points: [],
      },
    );
  });

  it("has no position without a plan", () => {
    expect(
      weightForecast(weightsChangingBy(-0.1), null, 80).position,
    ).toBeNull();
  });
});
