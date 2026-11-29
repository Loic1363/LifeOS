import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
  compareCalendarDates,
  formatCalendarDate,
  nextDay,
  previousDay,
} from "../calendar/calendar-date.js";
import { type Validated, invalidField, valid } from "../validation/issue.js";
import {
  type PlanOccurrence,
  byPlannedDate,
  isOpen,
  occurrenceDueOn,
} from "./occurrence.js";
import { judgedAgain } from "./occurrence-verdict.js";
import type { Plan } from "./plan.js";
import type { PlanEvidence } from "./plan-evidence.js";
import { intervalDays, staysToBeDone, toleranceDaysOf } from "./plan-rhythm.js";
import {
  type DateSpan,
  earlierOf,
  isAfter,
  isBefore,
  isWithinSpan,
  laterOf,
  nextMonthlyDate,
  nextWeekdayDate,
} from "./rhythm-dates.js";

export const OCCURRENCE_ACTION_KINDS = [
  "done",
  "decline",
  "postpone",
  "miss",
  "reset",
] as const;

export type OccurrenceActionKind = (typeof OCCURRENCE_ACTION_KINDS)[number];

export type OccurrenceAction =
  | { readonly kind: "done"; readonly doneOn: CalendarDate }
  | { readonly kind: "decline" }
  | { readonly kind: "postpone"; readonly to: CalendarDate }
  | { readonly kind: "miss" }
  | { readonly kind: "reset" };

export interface ActionContext {
  readonly plan: Plan;
  readonly timeline: readonly PlanOccurrence[];
  readonly evidence: PlanEvidence;
  readonly today: CalendarDate;
}

export interface ActionLimits {
  readonly actions: readonly OccurrenceActionKind[];
  readonly doneWithin: DateSpan | null;
  readonly postponeWithin: DateSpan | null;
}

export interface OccurrenceStanding {
  readonly plan: Plan;
  readonly occurrence: PlanOccurrence;
  readonly limits: ActionLimits;
  readonly overdueSince: CalendarDate | null;
}

export type OccurrenceChange =
  | { readonly kind: "save"; readonly occurrence: PlanOccurrence }
  | { readonly kind: "remove"; readonly dueOn: CalendarDate };

const NO_ACTIONS: ActionLimits = {
  actions: [],
  doneWithin: null,
  postponeWithin: null,
};

function inOrder(context: ActionContext): readonly PlanOccurrence[] {
  return [...context.timeline].sort(byPlannedDate);
}

export function nextOpenOccurrence(
  timeline: readonly PlanOccurrence[],
): PlanOccurrence | null {
  return [...timeline].sort(byPlannedDate).find(isOpen) ?? null;
}

function isTheNextOne(
  context: ActionContext,
  occurrence: PlanOccurrence,
): boolean {
  const next = nextOpenOccurrence(context.timeline);
  return next !== null && calendarDatesEqual(next.dueOn, occurrence.dueOn);
}

function keepsItsDate(plan: Plan): boolean {
  return plan.rhythm.kind !== "interval";
}

function span(from: CalendarDate, to: CalendarDate): DateSpan | null {
  return isAfter(from, to) ? null : { from, to };
}

function endOf(occurrence: PlanOccurrence): CalendarDate {
  return occurrence.state === "done" && occurrence.doneOn !== null
    ? occurrence.doneOn
    : laterOf(occurrence.plannedOn, occurrence.windowEnd);
}

function firstDayToBeDone(
  plan: Plan,
  occurrence: PlanOccurrence,
): CalendarDate {
  return addDays(
    earlierOf(occurrence.dueOn, occurrence.plannedOn),
    -toleranceDaysOf(plan.rhythm),
  );
}

function doneWithin(
  context: ActionContext,
  occurrence: PlanOccurrence,
): DateSpan | null {
  const { today } = context;
  if (occurrence.state === "done") {
    return null;
  }
  if (!isOpen(occurrence)) {
    return span(occurrence.windowStart, earlierOf(occurrence.windowEnd, today));
  }
  if (!isTheNextOne(context, occurrence)) {
    return null;
  }
  if (occurrence.snapshot.goal !== null) {
    return span(occurrence.windowStart, today);
  }
  const ordered = inOrder(context);
  const before =
    ordered[
      ordered.findIndex((candidate) =>
        calendarDatesEqual(candidate.dueOn, occurrence.dueOn),
      ) - 1
    ];
  const afterTheOneBefore =
    before === undefined
      ? earlierOf(occurrence.windowStart, today)
      : nextDay(endOf(before));
  const overdueAfterAMiss =
    before?.state === "missed" && staysToBeDone(context.plan.rhythm);
  return span(
    overdueAfterAMiss
      ? afterTheOneBefore
      : laterOf(afterTheOneBefore, firstDayToBeDone(context.plan, occurrence)),
    today,
  );
}

function nextDueAfter(plan: Plan, dueOn: CalendarDate): CalendarDate | null {
  const { rhythm } = plan;
  switch (rhythm.kind) {
    case "weekdays":
      return nextWeekdayDate(rhythm.weekdays, dueOn);
    case "interval":
      return addDays(dueOn, intervalDays(rhythm));
    case "monthly":
      return nextMonthlyDate(rhythm.dayOfMonth, dueOn);
    case "goal":
      return null;
  }
}

function postponeWithin(
  context: ActionContext,
  occurrence: PlanOccurrence,
): DateSpan | null {
  const { plan, today } = context;
  if (
    !isOpen(occurrence) ||
    (!keepsItsDate(plan) && !isTheNextOne(context, occurrence))
  ) {
    return null;
  }
  const nextDue = nextDueAfter(plan, occurrence.dueOn);
  if (nextDue === null) {
    return null;
  }
  const within = span(today, previousDay(nextDue));
  const onlyItsOwnDay =
    within !== null &&
    calendarDatesEqual(within.from, within.to) &&
    calendarDatesEqual(within.from, occurrence.plannedOn);
  return onlyItsOwnDay ? null : within;
}

function canBeDeclined(
  context: ActionContext,
  occurrence: PlanOccurrence,
): boolean {
  if (occurrence.state === "declined") {
    return false;
  }
  return (
    !isOpen(occurrence) ||
    keepsItsDate(context.plan) ||
    isTheNextOne(context, occurrence)
  );
}

function canBeMissed(
  context: ActionContext,
  occurrence: PlanOccurrence,
): boolean {
  return (
    (occurrence.state === "done" || occurrence.state === "declined") &&
    isBefore(occurrence.windowEnd, context.today)
  );
}

function canBeReset(occurrence: PlanOccurrence): boolean {
  return (
    occurrence.stored &&
    (occurrence.state === "postponed" || occurrence.resolvedBy === "manual")
  );
}

export function actionLimits(
  context: ActionContext,
  occurrence: PlanOccurrence,
): ActionLimits {
  if (context.plan.archivedOn !== null) {
    return NO_ACTIONS;
  }
  const done = doneWithin(context, occurrence);
  const postpone = postponeWithin(context, occurrence);
  const allowed: Readonly<Record<OccurrenceActionKind, boolean>> = {
    done: done !== null,
    decline: canBeDeclined(context, occurrence),
    postpone: postpone !== null,
    miss: canBeMissed(context, occurrence),
    reset: canBeReset(occurrence),
  };
  return {
    actions: OCCURRENCE_ACTION_KINDS.filter((kind) => allowed[kind]),
    doneWithin: done,
    postponeWithin: postpone,
  };
}

function between(within: DateSpan): string {
  return `must be between ${formatCalendarDate(within.from)} and ${formatCalendarDate(within.to)}`;
}

function manual(
  occurrence: PlanOccurrence,
  changes: Partial<PlanOccurrence>,
): OccurrenceChange {
  return {
    kind: "save",
    occurrence: {
      ...occurrence,
      doneOn: null,
      declinedOn: null,
      ...changes,
      resolvedBy: "manual",
      stored: true,
    },
  };
}

function resetOf(
  context: ActionContext,
  occurrence: PlanOccurrence,
): OccurrenceChange {
  const judged =
    occurrence.state === "postponed"
      ? null
      : judgedAgain(
          occurrence,
          context.plan.category,
          context.evidence,
          context.today,
        );
  return judged === null
    ? { kind: "remove", dueOn: occurrence.dueOn }
    : { kind: "save", occurrence: judged };
}

export function applyAction(
  context: ActionContext,
  dueOn: CalendarDate,
  action: OccurrenceAction,
): Validated<OccurrenceChange> {
  const occurrence = occurrenceDueOn(context.timeline, dueOn);
  if (occurrence === null) {
    return invalidField(["dueOn"], "is not an occurrence of this plan");
  }
  const limits = actionLimits(context, occurrence);
  if (!limits.actions.includes(action.kind)) {
    return invalidField(
      ["action"],
      `this occurrence cannot take the action ${action.kind}`,
    );
  }
  switch (action.kind) {
    case "done":
      if (
        limits.doneWithin === null ||
        !isWithinSpan(action.doneOn, limits.doneWithin)
      ) {
        return invalidField(
          ["doneOn"],
          limits.doneWithin === null
            ? "cannot be set"
            : between(limits.doneWithin),
        );
      }
      return valid(
        manual(occurrence, { state: "done", doneOn: action.doneOn }),
      );
    case "decline":
      return valid(
        manual(occurrence, { state: "declined", declinedOn: context.today }),
      );
    case "postpone":
      if (
        limits.postponeWithin === null ||
        !isWithinSpan(action.to, limits.postponeWithin) ||
        compareCalendarDates(action.to, occurrence.plannedOn) === 0
      ) {
        return invalidField(
          ["to"],
          limits.postponeWithin === null
            ? "cannot be set"
            : `${between(limits.postponeWithin)}, and another day than ${formatCalendarDate(occurrence.plannedOn)}`,
        );
      }
      return valid(
        manual(occurrence, {
          state: "postponed",
          plannedOn: action.to,
          windowStart: earlierOf(occurrence.windowStart, action.to),
          windowEnd: action.to,
        }),
      );
    case "miss":
      return valid(manual(occurrence, { state: "missed" }));
    case "reset":
      return valid(resetOf(context, occurrence));
  }
}
