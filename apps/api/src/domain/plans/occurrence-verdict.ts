import { type CalendarDate, daysBetween } from "../calendar/calendar-date.js";
import type { PlanOccurrence } from "./occurrence.js";
import {
  type PlanEvidence,
  goalProgress,
  validationDay,
} from "./plan-evidence.js";
import type { PlanCategory } from "./plan-rhythm.js";
import { earlierOf, isBefore } from "./rhythm-dates.js";

export const REVALIDATION_DAYS = 30;

export interface AutomaticVerdict {
  readonly state: "done" | "missed" | "open";
  readonly doneOn: CalendarDate | null;
  readonly amount: number | null;
}

type Judged = Pick<PlanOccurrence, "windowStart" | "windowEnd" | "snapshot">;

export function automaticVerdict(
  category: PlanCategory,
  occurrence: Judged,
  evidence: PlanEvidence,
  today: CalendarDate,
): AutomaticVerdict {
  const span = {
    from: occurrence.windowStart,
    to: earlierOf(occurrence.windowEnd, today),
  };
  const ended = isBefore(occurrence.windowEnd, today);
  const { goal } = occurrence.snapshot;
  if (goal !== null) {
    const progress = goalProgress(goal, evidence, span);
    if (progress.reachedOn !== null) {
      return {
        state: "done",
        doneOn: progress.reachedOn,
        amount: progress.amount,
      };
    }
    return {
      state: ended ? "missed" : "open",
      doneOn: null,
      amount: progress.amount,
    };
  }
  const doneOn = validationDay(category, occurrence.snapshot, evidence, span);
  if (doneOn !== null) {
    return { state: "done", doneOn, amount: null };
  }
  return { state: ended ? "missed" : "open", doneOn: null, amount: null };
}

export function followsTheData(
  row: PlanOccurrence,
  today: CalendarDate,
): boolean {
  return (
    row.state === "postponed" ||
    (row.resolvedBy === "automatic" &&
      daysBetween(row.windowEnd, today) <= REVALIDATION_DAYS)
  );
}

export function judgedAgain(
  row: PlanOccurrence,
  category: PlanCategory,
  evidence: PlanEvidence,
  today: CalendarDate,
): PlanOccurrence | null {
  const verdict = automaticVerdict(category, row, evidence, today);
  if (verdict.state === "open") {
    return row.state === "postponed" ? row : null;
  }
  return {
    ...row,
    state: verdict.state,
    doneOn: verdict.doneOn,
    declinedOn: null,
    amount: verdict.amount,
    resolvedBy: "automatic",
  };
}

export function rowsFollowingTheData(
  rows: readonly PlanOccurrence[],
  category: PlanCategory,
  evidence: PlanEvidence,
  today: CalendarDate,
): readonly PlanOccurrence[] {
  return rows.flatMap((row) => {
    if (!followsTheData(row, today)) {
      return [row];
    }
    const judged = judgedAgain(row, category, evidence, today);
    return judged === null ? [] : [judged];
  });
}
