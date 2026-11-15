import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  daysBetween,
} from "../calendar/calendar-date.js";
import { DAYS_PER_WEEK } from "../calendar/iso-week.js";
import type { WeightPlan } from "./weight-plan.js";

export const CORRIDOR_STEEPNESS = 1.5;

export interface CorridorEnds {
  readonly startWeightKg: number;
  readonly targetWeightKg: number;
}

export interface CorridorPoint {
  readonly date: CalendarDate;
  readonly fastKg: number;
  readonly slowKg: number;
  readonly middleKg: number;
}

function clampedFraction(elapsed: number): number {
  return Math.min(1, Math.max(0, elapsed));
}

export function fastCurve(ends: CorridorEnds, elapsed: number): number {
  const x = clampedFraction(elapsed);
  if (x === 0) {
    return ends.startWeightKg;
  }
  if (x === 1) {
    return ends.targetWeightKg;
  }
  const remaining =
    (Math.exp(-CORRIDOR_STEEPNESS * x) - Math.exp(-CORRIDOR_STEEPNESS)) /
    (1 - Math.exp(-CORRIDOR_STEEPNESS));
  return (
    ends.targetWeightKg + (ends.startWeightKg - ends.targetWeightKg) * remaining
  );
}

export function slowCurve(ends: CorridorEnds, elapsed: number): number {
  const x = clampedFraction(elapsed);
  if (x === 0) {
    return ends.startWeightKg;
  }
  if (x === 1) {
    return ends.targetWeightKg;
  }
  const covered =
    (Math.exp(CORRIDOR_STEEPNESS * x) - 1) / (Math.exp(CORRIDOR_STEEPNESS) - 1);
  return (
    ends.startWeightKg - (ends.startWeightKg - ends.targetWeightKg) * covered
  );
}

export function elapsedFraction(plan: WeightPlan, date: CalendarDate): number {
  const planDays = daysBetween(plan.startDate, plan.targetDate);
  if (planDays <= 0) {
    return 1;
  }
  return clampedFraction(daysBetween(plan.startDate, date) / planDays);
}

export function corridorAt(
  plan: WeightPlan,
  date: CalendarDate,
): CorridorPoint {
  const elapsed = elapsedFraction(plan, date);
  const fastKg = fastCurve(plan, elapsed);
  const slowKg = slowCurve(plan, elapsed);
  return { date, fastKg, slowKg, middleKg: (fastKg + slowKg) / 2 };
}

export function corridorPoints(plan: WeightPlan): readonly CorridorPoint[] {
  if (compareCalendarDates(plan.startDate, plan.targetDate) >= 0) {
    return [];
  }
  const points: CorridorPoint[] = [];
  for (
    let date = plan.startDate;
    compareCalendarDates(date, plan.targetDate) < 0;
    date = addDays(date, DAYS_PER_WEEK)
  ) {
    points.push(corridorAt(plan, date));
  }
  points.push(corridorAt(plan, plan.targetDate));
  return points;
}

export function corridorOn(
  plan: WeightPlan,
  today: CalendarDate,
): CorridorPoint | null {
  return compareCalendarDates(plan.startDate, today) < 0
    ? corridorAt(plan, today)
    : null;
}
