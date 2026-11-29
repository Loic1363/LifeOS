import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { PlanOccurrence } from "../../domain/plans/occurrence.js";
import type {
  Plan,
  PlanDetails,
  PlanLifetime,
} from "../../domain/plans/plan.js";

export interface PlanRepository {
  list(): Promise<readonly Plan[]>;
  find(id: number): Promise<Plan | null>;
  add(details: PlanDetails, activeFrom: CalendarDate): Promise<Plan>;
  update(id: number, details: PlanDetails): Promise<Plan | null>;
  setLifetime(id: number, lifetime: PlanLifetime): Promise<Plan | null>;
  listOccurrences(): Promise<readonly PlanOccurrence[]>;
  saveOccurrences(occurrences: readonly PlanOccurrence[]): Promise<void>;
  removeOccurrences(
    planId: number,
    dueDates: readonly CalendarDate[],
  ): Promise<void>;
  removeAll(): Promise<void>;
}

export const PLAN_REPOSITORY = Symbol("PlanRepository");
