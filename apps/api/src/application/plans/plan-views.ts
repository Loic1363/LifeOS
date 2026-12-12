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
import {
  type PlanPeriod,
  periodOn,
  periodsWithin,
} from "../../domain/plans/plan-periods.js";
import { type PlanStreak, streakOf } from "../../domain/plans/plan-streak.js";
import type { DateSpan } from "../../domain/plans/rhythm-dates.js";
import type { LoadedPlans, PlanState } from "./plan-timelines.js";

export const RECENT_OCCURRENCES = 8;
export const PLAN_HORIZON_DAYS = 62;

export type OccurrenceView = OccurrenceStanding;

export interface PeriodView {
  readonly period: PlanPeriod;
  readonly toActOn: OccurrenceView | null;
}

export interface PlanSummary {
  readonly plan: Plan;
  readonly linkName: string | null;
  readonly next: OccurrenceView | null;
  readonly period: PeriodView | null;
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
  };
}

export function periodView(
  state: PlanState,
  period: PlanPeriod,
  today: CalendarDate,
): PeriodView {
  return {
    period,
    toActOn:
      period.toActOn === null
        ? null
        : occurrenceView(state, period.toActOn, today),
  };
}

export function periodViewsWithin(
  states: readonly PlanState[],
  span: DateSpan,
  today: CalendarDate,
): readonly PeriodView[] {
  return states.flatMap((state) =>
    periodsWithin([state], span).map((period) =>
      periodView(state, period, today),
    ),
  );
}

export function linkNameOf(
  plan: Plan,
  linkNames: LoadedPlans["linkNames"],
): string | null {
  return plan.link === null
    ? null
    : (linkNames[plan.link.kind].get(plan.link.id) ?? null);
}

export function planSummary(
  state: PlanState,
  loaded: Pick<LoadedPlans, "today" | "linkNames">,
): PlanSummary {
  const { today } = loaded;
  const next = nextOpenOccurrence(state.timeline);
  const period = periodOn(state, today);
  return {
    plan: state.plan,
    linkName: linkNameOf(state.plan, loaded.linkNames),
    next: next === null ? null : occurrenceView(state, next, today),
    period: period === null ? null : periodView(state, period, today),
    streak: streakOf(state.timeline),
    recent: [...state.timeline]
      .sort(byDueDate)
      .filter((occurrence) => isSettledState(occurrence.state))
      .slice(-RECENT_OCCURRENCES),
  };
}
