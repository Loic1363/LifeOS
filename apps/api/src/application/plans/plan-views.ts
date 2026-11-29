import {
  type CalendarDate,
  addDays,
} from "../../domain/calendar/calendar-date.js";
import {
  type PlanOccurrence,
  byDueDate,
  isSettledState,
} from "../../domain/plans/occurrence.js";
import {
  type OccurrenceStanding,
  actionLimits,
  nextOpenOccurrence,
} from "../../domain/plans/occurrence-actions.js";
import type { Plan } from "../../domain/plans/plan.js";
import { overdueSince } from "../../domain/plans/plan-day.js";
import { type PlanStreak, streakOf } from "../../domain/plans/plan-streak.js";
import { isWithinSpan } from "../../domain/plans/rhythm-dates.js";
import type { LoadedPlans, PlanState } from "./plan-timelines.js";

export const RECENT_OCCURRENCES = 8;
export const PLAN_HORIZON_DAYS = 62;

export type OccurrenceView = OccurrenceStanding;

export interface PlanSummary {
  readonly plan: Plan;
  readonly linkName: string | null;
  readonly next: OccurrenceView | null;
  readonly current: OccurrenceView | null;
  readonly streak: PlanStreak;
  readonly recent: readonly PlanOccurrence[];
}

export function planHorizon(today: CalendarDate): CalendarDate {
  return addDays(today, PLAN_HORIZON_DAYS);
}

export function occurrenceView(
  state: PlanState,
  occurrence: PlanOccurrence,
  today: CalendarDate,
  overdue: CalendarDate | null = null,
): OccurrenceView {
  return {
    plan: state.plan,
    occurrence,
    limits: actionLimits(
      {
        plan: state.plan,
        timeline: state.timeline,
        evidence: state.evidence,
        today,
      },
      occurrence,
    ),
    overdueSince: overdue,
  };
}

export function linkNameOf(
  plan: Plan,
  linkNames: LoadedPlans["linkNames"],
): string | null {
  return plan.link === null
    ? null
    : (linkNames[plan.link.kind].get(plan.link.id) ?? null);
}

function currentPeriod(
  state: PlanState,
  today: CalendarDate,
): PlanOccurrence | null {
  return (
    state.timeline.find(
      (occurrence) =>
        occurrence.snapshot.goal !== null &&
        isWithinSpan(today, {
          from: occurrence.windowStart,
          to: occurrence.windowEnd,
        }),
    ) ?? null
  );
}

export function planSummary(
  state: PlanState,
  loaded: Pick<LoadedPlans, "today" | "linkNames">,
): PlanSummary {
  const { today } = loaded;
  const next = nextOpenOccurrence(state.timeline);
  const current = currentPeriod(state, today);
  return {
    plan: state.plan,
    linkName: linkNameOf(state.plan, loaded.linkNames),
    next:
      next === null
        ? null
        : occurrenceView(state, next, today, overdueSince(state, today)),
    current: current === null ? null : occurrenceView(state, current, today),
    streak: streakOf(state.timeline),
    recent: [...state.timeline]
      .sort(byDueDate)
      .filter((occurrence) => isSettledState(occurrence.state))
      .slice(-RECENT_OCCURRENCES),
  };
}
