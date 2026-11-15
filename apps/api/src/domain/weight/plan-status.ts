import {
  type CalendarDate,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import { corridorAt } from "./corridor.js";
import type { LoggedWeight } from "./logged-weight.js";
import type { WeightPlan } from "./weight-plan.js";

export const CORRIDOR_POSITIONS = ["inside", "ahead", "behind"] as const;

export type CorridorPosition = (typeof CORRIDOR_POSITIONS)[number];

export interface PlanStatus {
  readonly date: CalendarDate;
  readonly weightKg: number;
  readonly fastKg: number;
  readonly slowKg: number;
  readonly position: CorridorPosition;
  readonly requiredKgPerWeek: number | null;
}

export function corridorPosition(
  plan: WeightPlan,
  weightKg: number,
  fastKg: number,
  slowKg: number,
): CorridorPosition {
  const direction = plan.targetWeightKg > plan.startWeightKg ? 1 : -1;
  const beyondFast = (weightKg - fastKg) * direction > 0;
  const shortOfSlow = (weightKg - slowKg) * direction < 0;
  if (beyondFast) {
    return "ahead";
  }
  return shortOfSlow ? "behind" : "inside";
}

export function requiredWeeklyPace(
  plan: WeightPlan,
  weightKg: number,
  today: CalendarDate,
): number | null {
  const daysLeft = daysBetween(today, plan.targetDate);
  if (daysLeft <= 0) {
    return null;
  }
  return (plan.targetWeightKg - weightKg) / (daysLeft / DAYS_PER_WEEK);
}

export function planStatus(
  plan: WeightPlan | null,
  latest: LoggedWeight | null,
  today: CalendarDate,
): PlanStatus | null {
  if (
    plan === null ||
    latest === null ||
    compareCalendarDates(latest.date, plan.startDate) < 0
  ) {
    return null;
  }
  const { fastKg, slowKg } = corridorAt(plan, latest.date);
  return {
    date: latest.date,
    weightKg: latest.weightKg,
    fastKg,
    slowKg,
    position: corridorPosition(plan, latest.weightKg, fastKg, slowKg),
    requiredKgPerWeek: requiredWeeklyPace(plan, latest.weightKg, today),
  };
}
