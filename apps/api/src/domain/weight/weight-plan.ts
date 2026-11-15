import type { CalendarDate } from "../calendar/calendar-date.js";
import type { Goals } from "../goals/goals.js";

export interface WeightPlan {
  readonly startDate: CalendarDate;
  readonly startWeightKg: number;
  readonly targetDate: CalendarDate;
  readonly targetWeightKg: number;
}

export function weightPlanOf(goals: Goals): WeightPlan | null {
  if (
    goals.planStartDate === null ||
    goals.planStartWeightKg === null ||
    goals.targetWeightDate === null ||
    goals.targetWeightKg === null
  ) {
    return null;
  }
  return {
    startDate: goals.planStartDate,
    startWeightKg: goals.planStartWeightKg,
    targetDate: goals.targetWeightDate,
    targetWeightKg: goals.targetWeightKg,
  };
}
