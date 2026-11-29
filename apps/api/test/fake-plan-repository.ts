import type { PlanRepository } from "../src/application/plans/plan-repository.js";
import {
  type CalendarDate,
  calendarDatesEqual,
  compareCalendarDates,
} from "../src/domain/calendar/calendar-date.js";
import type { PlanOccurrence } from "../src/domain/plans/occurrence.js";
import type {
  Plan,
  PlanDetails,
  PlanLifetime,
} from "../src/domain/plans/plan.js";

function sameRow(left: PlanOccurrence, right: PlanOccurrence): boolean {
  return (
    left.planId === right.planId && calendarDatesEqual(left.dueOn, right.dueOn)
  );
}

export class FakePlanRepository implements PlanRepository {
  private plans: Plan[] = [];
  private occurrences: PlanOccurrence[] = [];
  private nextId = 1;

  list(): Promise<readonly Plan[]> {
    return Promise.resolve([...this.plans]);
  }

  find(id: number): Promise<Plan | null> {
    return Promise.resolve(this.plans.find((plan) => plan.id === id) ?? null);
  }

  add(details: PlanDetails, activeFrom: CalendarDate): Promise<Plan> {
    const plan: Plan = {
      id: this.nextId,
      ...details,
      activeFrom,
      pausedOn: null,
      archivedOn: null,
    };
    this.nextId += 1;
    this.plans.push(plan);
    return Promise.resolve(plan);
  }

  private replace(id: number, change: (plan: Plan) => Plan): Plan | null {
    const index = this.plans.findIndex((plan) => plan.id === id);
    const before = this.plans[index];
    if (before === undefined) {
      return null;
    }
    const after = change(before);
    this.plans[index] = after;
    return after;
  }

  update(id: number, details: PlanDetails): Promise<Plan | null> {
    return Promise.resolve(
      this.replace(id, (plan) => ({ ...plan, ...details })),
    );
  }

  setLifetime(id: number, lifetime: PlanLifetime): Promise<Plan | null> {
    return Promise.resolve(
      this.replace(id, (plan) => ({
        ...plan,
        activeFrom: lifetime.activeFrom,
        pausedOn: lifetime.pausedOn,
        archivedOn: lifetime.archivedOn,
      })),
    );
  }

  listOccurrences(): Promise<readonly PlanOccurrence[]> {
    return Promise.resolve(
      [...this.occurrences].sort(
        (left, right) =>
          left.planId - right.planId ||
          compareCalendarDates(left.dueOn, right.dueOn),
      ),
    );
  }

  saveOccurrences(occurrences: readonly PlanOccurrence[]): Promise<void> {
    for (const occurrence of occurrences) {
      if (occurrence.state === "planned") {
        throw new Error("A planned occurrence is derived, never stored");
      }
      this.occurrences = [
        ...this.occurrences.filter((row) => !sameRow(row, occurrence)),
        { ...occurrence, stored: true },
      ];
    }
    return Promise.resolve();
  }

  removeOccurrences(
    planId: number,
    dueDates: readonly CalendarDate[],
  ): Promise<void> {
    this.occurrences = this.occurrences.filter(
      (row) =>
        row.planId !== planId ||
        !dueDates.some((date) => calendarDatesEqual(date, row.dueOn)),
    );
    return Promise.resolve();
  }

  removeAll(): Promise<void> {
    this.plans = [];
    this.occurrences = [];
    return Promise.resolve();
  }
}
