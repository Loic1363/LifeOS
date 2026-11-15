import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import type { WeightTrend } from "./trend.js";
import type { WeightPlan } from "./weight-plan.js";

export const PLAN_POSITIONS = [
  "ahead",
  "on_track",
  "behind",
  "no_trend",
] as const;

export type PlanPosition = (typeof PLAN_POSITIONS)[number];

export const PLAN_POSITION_TOLERANCE_DAYS = 14;

export function daysFromTargetDate(
  plan: WeightPlan | null,
  projectedDate: CalendarDate | null,
): number | null {
  return plan === null || projectedDate === null
    ? null
    : daysBetween(plan.targetDate, projectedDate);
}

export function planPosition(
  plan: WeightPlan | null,
  trend: WeightTrend | null,
  projectedDate: CalendarDate | null,
): PlanPosition | null {
  if (plan === null) {
    return null;
  }
  if (trend === null) {
    return "no_trend";
  }
  const offset = daysFromTargetDate(plan, projectedDate);
  if (offset === null || offset > PLAN_POSITION_TOLERANCE_DAYS) {
    return "behind";
  }
  return offset < -PLAN_POSITION_TOLERANCE_DAYS ? "ahead" : "on_track";
}
