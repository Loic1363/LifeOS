import {
  type CalendarDate,
  calendarDatesEqual,
} from "../calendar/calendar-date.js";
import {
  type PlanOccurrence,
  isSettledState,
  occurrenceDueOn,
} from "./occurrence.js";
import { type TimelineInput, planTimeline } from "./plan-timeline.js";

export interface Settlement {
  readonly saves: readonly PlanOccurrence[];
  readonly removals: readonly CalendarDate[];
}

export const NOTHING_TO_SETTLE: Settlement = { saves: [], removals: [] };

function sameDate(
  left: CalendarDate | null,
  right: CalendarDate | null,
): boolean {
  return left === null || right === null
    ? left === right
    : calendarDatesEqual(left, right);
}

export function sameResolution(
  left: PlanOccurrence,
  right: PlanOccurrence,
): boolean {
  return (
    left.state === right.state &&
    left.resolvedBy === right.resolvedBy &&
    left.amount === right.amount &&
    sameDate(left.doneOn, right.doneOn) &&
    sameDate(left.declinedOn, right.declinedOn) &&
    sameDate(left.plannedOn, right.plannedOn) &&
    sameDate(left.windowEnd, right.windowEnd)
  );
}

function belongsInStore(occurrence: PlanOccurrence): boolean {
  return occurrence.stored || isSettledState(occurrence.state);
}

export function settlementOf(input: Omit<TimelineInput, "until">): Settlement {
  const timeline = planTimeline({ ...input, until: input.today });
  const saves = timeline.filter(belongsInStore).flatMap((occurrence) => {
    const before = occurrenceDueOn(input.stored, occurrence.dueOn);
    return before !== null && sameResolution(before, occurrence)
      ? []
      : [{ ...occurrence, stored: true }];
  });
  const removals = input.stored
    .filter((row) => {
      const now = occurrenceDueOn(timeline, row.dueOn);
      return now === null || !belongsInStore(now);
    })
    .map((row) => row.dueOn);
  return { saves, removals };
}

export function isNothing(settlement: Settlement): boolean {
  return settlement.saves.length === 0 && settlement.removals.length === 0;
}
