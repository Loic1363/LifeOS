import type { CalendarDate } from "../calendar/calendar-date.js";
import type { LoggedWeight } from "./logged-weight.js";
import {
  type PlanPosition,
  daysFromTargetDate,
  planPosition,
} from "./plan-position.js";
import {
  type ProjectionPoint,
  kgPerWeekOf,
  projectedDateOf,
  projectionPoints,
  weightTrend,
} from "./trend.js";
import type { WeightPlan } from "./weight-plan.js";

export interface WeightForecast {
  readonly position: PlanPosition | null;
  readonly kgPerWeek: number | null;
  readonly projectedDate: CalendarDate | null;
  readonly daysFromTargetDate: number | null;
  readonly points: readonly ProjectionPoint[];
}

export function weightForecast(
  weights: readonly LoggedWeight[],
  plan: WeightPlan | null,
  targetWeightKg: number | null,
): WeightForecast {
  const trend = weightTrend(weights);
  if (trend === null) {
    return {
      position: planPosition(plan, null, null),
      kgPerWeek: null,
      projectedDate: null,
      daysFromTargetDate: null,
      points: [],
    };
  }
  const projectedDate = projectedDateOf(trend, targetWeightKg);
  return {
    position: planPosition(plan, trend, projectedDate),
    kgPerWeek: kgPerWeekOf(trend),
    projectedDate,
    daysFromTargetDate: daysFromTargetDate(plan, projectedDate),
    points: projectionPoints(trend, projectedDate),
  };
}
