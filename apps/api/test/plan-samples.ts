import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import type {
  OccurrenceState,
  PlanOccurrence,
  SettledOccurrence,
} from "../src/domain/plans/occurrence.js";
import type { Plan } from "../src/domain/plans/plan.js";
import {
  NO_EVIDENCE,
  type PlanEvidence,
} from "../src/domain/plans/plan-evidence.js";
import type {
  GoalRhythm,
  IntervalRhythm,
  MonthlyRhythm,
  WeekdaysRhythm,
} from "../src/domain/plans/plan-rhythm.js";
import {
  type TimelineInput,
  planTimeline,
  snapshotOf,
} from "../src/domain/plans/plan-timeline.js";

export function day(text: string): CalendarDate {
  const parsed = parseCalendarDate(text);
  if (!parsed.ok) {
    throw new Error(`${text} is not a date`);
  }
  return parsed.value;
}

export const EVERY_TEN_DAYS: IntervalRhythm = {
  kind: "interval",
  every: 10,
  unit: "days",
  toleranceDays: 3,
};

export const TUESDAY_EVENING: WeekdaysRhythm = {
  kind: "weekdays",
  weekdays: [2],
  startMinute: 19 * 60,
  endMinute: 20 * 60,
};

export const FIRST_OF_THE_MONTH: MonthlyRhythm = {
  kind: "monthly",
  dayOfMonth: 1,
  toleranceDays: 3,
};

export const HUNDRED_PAGES_A_WEEK: GoalRhythm = {
  kind: "goal",
  period: "week",
  unit: "pages",
  amount: 100,
};

export function samplePlan(changes: Partial<Plan> = {}): Plan {
  return {
    id: 1,
    category: "home",
    name: "Tidy the room",
    link: null,
    rhythm: EVERY_TEN_DAYS,
    targetKm: null,
    activeFrom: day("2026-12-01"),
    pausedOn: null,
    archivedOn: null,
    ...changes,
  };
}

export interface StoredSample {
  readonly dueOn: string;
  readonly state: Exclude<OccurrenceState, "planned">;
  readonly doneOn?: string;
  readonly declinedOn?: string;
  readonly plannedOn?: string;
  readonly windowStart?: string;
  readonly windowEnd?: string;
  readonly resolvedBy?: "manual" | "automatic";
  readonly amount?: number;
}

export function storedOccurrence(
  plan: Plan,
  sample: StoredSample,
): PlanOccurrence {
  const dueOn = day(sample.dueOn);
  const plannedOn =
    sample.plannedOn === undefined ? dueOn : day(sample.plannedOn);
  return {
    planId: plan.id,
    dueOn,
    plannedOn,
    windowStart:
      sample.windowStart === undefined ? dueOn : day(sample.windowStart),
    windowEnd:
      sample.windowEnd === undefined ? plannedOn : day(sample.windowEnd),
    state: sample.state,
    doneOn: sample.doneOn === undefined ? null : day(sample.doneOn),
    declinedOn: sample.declinedOn === undefined ? null : day(sample.declinedOn),
    resolvedBy: sample.resolvedBy ?? "manual",
    snapshot: snapshotOf(plan),
    amount: sample.amount ?? null,
    stored: true,
  };
}

export interface TimelineSample {
  readonly plan: Plan;
  readonly today: string;
  readonly until?: string;
  readonly stored?: readonly StoredSample[];
  readonly evidence?: Partial<PlanEvidence>;
  readonly historyFrom?: string;
}

export function timelineInput(sample: TimelineSample): TimelineInput {
  return {
    plan: sample.plan,
    stored: (sample.stored ?? []).map((row) =>
      storedOccurrence(sample.plan, row),
    ),
    evidence: { ...NO_EVIDENCE, ...sample.evidence },
    today: day(sample.today),
    until: day(sample.until ?? sample.today),
    historyFrom:
      sample.historyFrom === undefined ? null : day(sample.historyFrom),
  };
}

export function timelineOf(sample: TimelineSample): readonly PlanOccurrence[] {
  return planTimeline(timelineInput(sample));
}

export function told(occurrence: PlanOccurrence): string {
  const done =
    occurrence.doneOn === null
      ? ""
      : ` on ${formatCalendarDate(occurrence.doneOn)}`;
  return `${formatCalendarDate(occurrence.dueOn)} ${occurrence.state}${done}`;
}

export function toldAll(
  occurrences: readonly PlanOccurrence[],
): readonly string[] {
  return occurrences.map(told);
}

export function onDays(...days: readonly string[]): readonly CalendarDate[] {
  return days.map(day);
}

export function amountsOn(
  entries: Readonly<Record<string, number>>,
): readonly { readonly date: CalendarDate; readonly amount: number }[] {
  return Object.entries(entries).map(([date, amount]) => ({
    date: day(date),
    amount,
  }));
}

export function settledHomeOccurrence(
  state: "done" | "declined" | "missed",
  settledOn: CalendarDate,
  planId = 1,
): SettledOccurrence {
  return {
    ...storedOccurrence(samplePlan({ id: planId }), {
      dueOn: formatCalendarDate(settledOn),
      state,
      ...(state === "done" ? { doneOn: formatCalendarDate(settledOn) } : {}),
    }),
    state,
    settledOn,
  };
}
