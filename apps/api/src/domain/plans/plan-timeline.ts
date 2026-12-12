import {
  type CalendarDate,
  calendarDateRange,
  calendarDatesEqual,
} from "../calendar/calendar-date.js";
import { roundTo } from "../numbers/rounding.js";
import {
  type OccurrenceSnapshot,
  type PlanOccurrence,
  byPlannedDate,
  isOneTimeOfAPeriod,
  occurrenceDueOn,
} from "./occurrence.js";
import {
  automaticVerdict,
  followsTheData,
  rowsFollowingTheData,
} from "./occurrence-verdict.js";
import { type Plan, lastActiveDay } from "./plan.js";
import { type PlanEvidence, validationDays } from "./plan-evidence.js";
import {
  type FrequencyRhythm,
  KILOMETRE_DECIMALS,
  KILOMETRE_STEP,
  TIMES_UNIT,
  type WeekdaysRhythm,
  countsTimes,
} from "./plan-rhythm.js";
import {
  type DateSpan,
  earlierOf,
  fixedDaysBetween,
  isAfter,
  isBefore,
  laterOf,
  periodsBetween,
  spanDays,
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
      rhythm.kind === "frequency"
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

function fixedDayOccurrences(
  derivation: Derivation,
  rhythm: WeekdaysRhythm,
): readonly PlanOccurrence[] {
  return judgedWindows(
    derivation,
    fixedDaysBetween(
      rhythm,
      derivation.plan.activeFrom,
      derivation.start,
      derivation.until,
    ).map((date) => ({ dueOn: date, windowStart: date, windowEnd: date })),
    snapshotOf(derivation.plan),
  );
}

export function proratedAmount(
  rhythm: Pick<FrequencyRhythm, "unit" | "amount">,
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

interface CountedPeriod {
  readonly period: DateSpan;
  readonly countedFrom: CalendarDate;
  readonly amount: number;
}

function countedPeriods(
  derivation: Derivation,
  rhythm: FrequencyRhythm,
): readonly CountedPeriod[] {
  return periodsBetween(
    rhythm,
    derivation.plan.activeFrom,
    derivation.start,
    derivation.until,
  ).map((period) => {
    const countedFrom = laterOf(period.from, derivation.start);
    return {
      period,
      countedFrom,
      amount: proratedAmount(rhythm, period, countedFrom),
    };
  });
}

function periodResults(
  derivation: Derivation,
  rhythm: FrequencyRhythm,
): readonly PlanOccurrence[] {
  const snapshot = snapshotOf(derivation.plan);
  return countedPeriods(derivation, rhythm).flatMap(
    ({ period, countedFrom, amount }) =>
      judgedWindows(
        derivation,
        [{ dueOn: period.to, windowStart: countedFrom, windowEnd: period.to }],
        {
          ...snapshot,
          goal: { period: rhythm.period, unit: rhythm.unit, amount },
        },
      ),
  );
}

function belongsToThePeriod(
  row: PlanOccurrence,
  counted: CountedPeriod,
): boolean {
  return (
    isOneTimeOfAPeriod(row) &&
    calendarDatesEqual(row.windowEnd, counted.period.to) &&
    !isBefore(row.windowStart, counted.countedFrom)
  );
}

function daysOfThePeriod(counted: CountedPeriod): readonly CalendarDate[] {
  return [
    ...calendarDateRange(counted.countedFrom, counted.period.to),
    ...calendarDateRange(counted.period.from, counted.period.to).filter((day) =>
      isBefore(day, counted.countedFrom),
    ),
  ];
}

function daysNotYetCredited(
  days: readonly CalendarDate[],
  rows: readonly PlanOccurrence[],
): CalendarDate[] {
  const left = [...days];
  for (const row of rows) {
    const { doneOn } = row;
    const index =
      row.state !== "done" || doneOn === null
        ? -1
        : left.findIndex((day) => calendarDatesEqual(day, doneOn));
    if (index !== -1) {
      left.splice(index, 1);
    }
  }
  return left;
}

function wasSetAsNotDone(row: PlanOccurrence | null): boolean {
  return row !== null && row.state === "missed" && row.resolvedBy === "manual";
}

function timesOfThePeriod(
  derivation: Derivation,
  counted: CountedPeriod,
  snapshot: OccurrenceSnapshot,
): readonly PlanOccurrence[] {
  const { period, countedFrom } = counted;
  const window = { windowStart: countedFrom, windowEnd: period.to };
  if (!endsWhileActive(derivation, { dueOn: period.to, ...window })) {
    return [];
  }
  const kept = derivation.rows.filter((row) =>
    belongsToThePeriod(row, counted),
  );
  let stillNeeded = Math.max(0, counted.amount - kept.length);
  const evidenceDays = daysNotYetCredited(
    validationDays(derivation.plan.category, snapshot, derivation.evidence, {
      from: countedFrom,
      to: earlierOf(period.to, derivation.today),
    }),
    kept,
  );
  const ended = isBefore(period.to, derivation.today);
  const times: PlanOccurrence[] = [];
  for (const key of daysOfThePeriod(counted)) {
    const stored = occurrenceDueOn(derivation.rows, key);
    if (wasSetAsNotDone(stored)) {
      evidenceDays.shift();
    }
    if (stored !== null || stillNeeded === 0) {
      continue;
    }
    stillNeeded -= 1;
    const open: PlanOccurrence = {
      ...planned(derivation, { dueOn: key, ...window }, snapshot),
      plannedOn: period.to,
    };
    const doneOn = evidenceDays.shift();
    if (doneOn !== undefined) {
      times.push({ ...open, state: "done", doneOn, resolvedBy: "automatic" });
    } else {
      times.push(
        ended ? { ...open, state: "missed", resolvedBy: "automatic" } : open,
      );
    }
  }
  return times;
}

function timesOccurrences(
  derivation: Derivation,
  rhythm: FrequencyRhythm,
): readonly PlanOccurrence[] {
  const snapshot = snapshotOf(derivation.plan);
  return countedPeriods(derivation, rhythm).flatMap((counted) =>
    timesOfThePeriod(derivation, counted, {
      ...snapshot,
      goal: {
        period: rhythm.period,
        unit: TIMES_UNIT,
        amount: counted.amount,
      },
    }),
  );
}

function derivedOccurrences(derivation: Derivation): readonly PlanOccurrence[] {
  const { rhythm } = derivation.plan;
  if (rhythm.kind === "weekdays") {
    return fixedDayOccurrences(derivation, rhythm);
  }
  return countsTimes(rhythm)
    ? timesOccurrences(derivation, rhythm)
    : periodResults(derivation, rhythm);
}

function isCountedAgain(
  row: PlanOccurrence,
  plan: Plan,
  start: CalendarDate,
  today: CalendarDate,
): boolean {
  const lastDay = lastActiveDay(plan);
  return (
    countsTimes(plan.rhythm) &&
    followsTheData(row, today) &&
    !isBefore(row.windowStart, start) &&
    (lastDay === null || !isAfter(row.windowEnd, lastDay))
  );
}

function rowsKept(
  input: TimelineInput,
  start: CalendarDate,
): readonly PlanOccurrence[] {
  const times = input.stored.filter(isOneTimeOfAPeriod);
  const others = input.stored.filter((row) => !isOneTimeOfAPeriod(row));
  return [
    ...times.filter(
      (row) => !isCountedAgain(row, input.plan, start, input.today),
    ),
    ...rowsFollowingTheData(
      others,
      input.plan.category,
      input.evidence,
      input.today,
    ),
  ];
}

export function planTimeline(input: TimelineInput): readonly PlanOccurrence[] {
  const start = derivationStart(input.plan, input.historyFrom);
  const rows = rowsKept(input, start);
  const derived = derivedOccurrences({
    ...input,
    rows,
    start,
    lastDay: lastActiveDay(input.plan),
  });
  return [...rows, ...derived].sort(byPlannedDate);
}
