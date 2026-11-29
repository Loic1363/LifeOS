import {
  type CalendarDate,
  addDays,
  nextDay,
} from "../calendar/calendar-date.js";
import { roundTo } from "../numbers/rounding.js";
import {
  type OccurrenceSnapshot,
  type PlanOccurrence,
  byDueDate,
  byPlannedDate,
  occurrenceDueOn,
} from "./occurrence.js";
import {
  automaticVerdict,
  rowsFollowingTheData,
} from "./occurrence-verdict.js";
import { type Plan, lastActiveDay } from "./plan.js";
import type { PlanEvidence } from "./plan-evidence.js";
import {
  type GoalRhythm,
  type IntervalRhythm,
  KILOMETRE_DECIMALS,
  KILOMETRE_STEP,
  type MonthlyRhythm,
  type WeekdaysRhythm,
  intervalDays,
} from "./plan-rhythm.js";
import {
  type DateSpan,
  isAfter,
  laterOf,
  monthlyDatesBetween,
  periodsBetween,
  spanDays,
  weekdayDatesBetween,
} from "./rhythm-dates.js";

export interface TimelineInput {
  readonly plan: Plan;
  readonly stored: readonly PlanOccurrence[];
  readonly evidence: PlanEvidence;
  readonly today: CalendarDate;
  readonly until: CalendarDate;
  readonly historyFrom: CalendarDate | null;
}

interface Derivation extends TimelineInput {
  readonly rows: readonly PlanOccurrence[];
  readonly start: CalendarDate;
  readonly lastDay: CalendarDate | null;
}

interface Window {
  readonly dueOn: CalendarDate;
  readonly windowStart: CalendarDate;
  readonly windowEnd: CalendarDate;
}

export function snapshotOf(plan: Plan): OccurrenceSnapshot {
  const { rhythm } = plan;
  return {
    title: plan.name,
    startMinute: rhythm.kind === "weekdays" ? rhythm.startMinute : null,
    endMinute: rhythm.kind === "weekdays" ? rhythm.endMinute : null,
    targetKm: plan.targetKm,
    goal:
      rhythm.kind === "goal"
        ? { period: rhythm.period, unit: rhythm.unit, amount: rhythm.amount }
        : null,
  };
}

export function derivationStart(
  plan: Plan,
  historyFrom: CalendarDate | null,
): CalendarDate {
  return historyFrom === null
    ? plan.activeFrom
    : laterOf(plan.activeFrom, historyFrom);
}

function endsWhileActive(derivation: Derivation, window: Window): boolean {
  return (
    derivation.lastDay === null ||
    !isAfter(window.windowEnd, derivation.lastDay)
  );
}

function planned(
  derivation: Derivation,
  window: Window,
  snapshot: OccurrenceSnapshot,
): PlanOccurrence {
  return {
    planId: derivation.plan.id,
    dueOn: window.dueOn,
    plannedOn: window.dueOn,
    windowStart: window.windowStart,
    windowEnd: window.windowEnd,
    state: "planned",
    doneOn: null,
    declinedOn: null,
    resolvedBy: null,
    snapshot,
    amount: null,
    stored: false,
  };
}

function judged(
  derivation: Derivation,
  window: Window,
  snapshot: OccurrenceSnapshot,
): PlanOccurrence {
  const occurrence = planned(derivation, window, snapshot);
  const verdict = automaticVerdict(
    derivation.plan.category,
    occurrence,
    derivation.evidence,
    derivation.today,
  );
  return verdict.state === "open"
    ? { ...occurrence, amount: verdict.amount }
    : {
        ...occurrence,
        state: verdict.state,
        doneOn: verdict.doneOn,
        amount: verdict.amount,
        resolvedBy: "automatic",
      };
}

function judgedWindows(
  derivation: Derivation,
  windows: readonly Window[],
  snapshot: OccurrenceSnapshot,
): readonly PlanOccurrence[] {
  return windows
    .filter(
      (window) =>
        occurrenceDueOn(derivation.rows, window.dueOn) === null &&
        endsWhileActive(derivation, window),
    )
    .map((window) => judged(derivation, window, snapshot));
}

function weekdayOccurrences(
  derivation: Derivation,
  rhythm: WeekdaysRhythm,
): readonly PlanOccurrence[] {
  return judgedWindows(
    derivation,
    weekdayDatesBetween(
      rhythm.weekdays,
      derivation.start,
      derivation.until,
    ).map((date) => ({ dueOn: date, windowStart: date, windowEnd: date })),
    snapshotOf(derivation.plan),
  );
}

function monthlyOccurrences(
  derivation: Derivation,
  rhythm: MonthlyRhythm,
): readonly PlanOccurrence[] {
  return judgedWindows(
    derivation,
    monthlyDatesBetween(
      rhythm.dayOfMonth,
      derivation.start,
      derivation.until,
    ).map((date) => ({
      dueOn: date,
      windowStart: laterOf(
        addDays(date, -rhythm.toleranceDays),
        derivation.start,
      ),
      windowEnd: addDays(date, rhythm.toleranceDays),
    })),
    snapshotOf(derivation.plan),
  );
}

export function proratedAmount(
  rhythm: GoalRhythm,
  period: DateSpan,
  countedFrom: CalendarDate,
): number {
  const share =
    spanDays({ from: countedFrom, to: period.to }) / spanDays(period);
  if (share >= 1) {
    return rhythm.amount;
  }
  return rhythm.unit === "kilometres"
    ? Math.max(
        KILOMETRE_STEP,
        roundTo(rhythm.amount * share, KILOMETRE_DECIMALS),
      )
    : Math.max(1, Math.ceil(rhythm.amount * share));
}

function goalOccurrences(
  derivation: Derivation,
  rhythm: GoalRhythm,
): readonly PlanOccurrence[] {
  const snapshot = snapshotOf(derivation.plan);
  return periodsBetween(rhythm.period, derivation.start, derivation.until)
    .map((period) => {
      const windowStart = laterOf(period.from, derivation.start);
      return {
        window: { dueOn: period.to, windowStart, windowEnd: period.to },
        amount: proratedAmount(rhythm, period, windowStart),
      };
    })
    .flatMap(({ window, amount }) =>
      judgedWindows(derivation, [window], {
        ...snapshot,
        goal: { period: rhythm.period, unit: rhythm.unit, amount },
      }),
    );
}

interface ChainAnchor {
  readonly dueOn: CalendarDate;
  readonly freeFrom: CalendarDate;
  readonly open: boolean;
}

function chainAnchor(derivation: Derivation, days: number): ChainAnchor {
  const { start } = derivation;
  const latest = [...derivation.rows].sort(byDueDate).at(-1);
  if (latest === undefined) {
    return { dueOn: start, freeFrom: start, open: false };
  }
  if (latest.state === "postponed") {
    return {
      dueOn: addDays(latest.plannedOn, days),
      freeFrom: nextDay(latest.plannedOn),
      open: true,
    };
  }
  const settledBy =
    latest.state === "done" && latest.doneOn !== null
      ? latest.doneOn
      : laterOf(latest.plannedOn, latest.windowEnd);
  const countedFrom =
    latest.state === "done" && latest.doneOn !== null
      ? latest.doneOn
      : latest.plannedOn;
  return {
    dueOn: laterOf(addDays(countedFrom, days), start),
    freeFrom: laterOf(nextDay(settledBy), start),
    open: false,
  };
}

function intervalOccurrences(
  derivation: Derivation,
  rhythm: IntervalRhythm,
): readonly PlanOccurrence[] {
  const days = intervalDays(rhythm);
  const snapshot = snapshotOf(derivation.plan);
  const occurrences: PlanOccurrence[] = [];
  let { dueOn, freeFrom, open } = chainAnchor(derivation, days);
  while (!isAfter(dueOn, derivation.until)) {
    const windowEnd = addDays(dueOn, rhythm.toleranceDays);
    if (open) {
      const window = {
        dueOn,
        windowStart: addDays(dueOn, -rhythm.toleranceDays),
        windowEnd,
      };
      if (!endsWhileActive(derivation, window)) {
        break;
      }
      occurrences.push(planned(derivation, window, snapshot));
      dueOn = addDays(dueOn, days);
      continue;
    }
    const window = { dueOn, windowStart: freeFrom, windowEnd };
    if (!endsWhileActive(derivation, window)) {
      break;
    }
    const occurrence = judged(derivation, window, snapshot);
    occurrences.push(occurrence);
    if (occurrence.state === "done" && occurrence.doneOn !== null) {
      freeFrom = nextDay(occurrence.doneOn);
      dueOn = addDays(occurrence.doneOn, days);
    } else {
      open = occurrence.state === "planned";
      freeFrom = nextDay(windowEnd);
      dueOn = addDays(dueOn, days);
    }
  }
  return occurrences;
}

function derivedOccurrences(derivation: Derivation): readonly PlanOccurrence[] {
  const { rhythm } = derivation.plan;
  switch (rhythm.kind) {
    case "weekdays":
      return weekdayOccurrences(derivation, rhythm);
    case "interval":
      return intervalOccurrences(derivation, rhythm);
    case "monthly":
      return monthlyOccurrences(derivation, rhythm);
    case "goal":
      return goalOccurrences(derivation, rhythm);
  }
}

export function planTimeline(input: TimelineInput): readonly PlanOccurrence[] {
  const rows = rowsFollowingTheData(
    input.stored,
    input.plan.category,
    input.evidence,
    input.today,
  );
  const derived = derivedOccurrences({
    ...input,
    rows,
    start: derivationStart(input.plan, input.historyFrom),
    lastDay: lastActiveDay(input.plan),
  });
  return [...rows, ...derived].sort(byPlannedDate);
}
