import type { DemoPlan } from "../../../src/application/demo/demo-plans.ts";
import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
} from "../../../src/domain/calendar/calendar-date.ts";
import type { PlanOccurrence } from "../../../src/domain/plans/occurrence.ts";
import {
  type OccurrenceAction,
  applyAction,
  nextOpenOccurrence,
} from "../../../src/domain/plans/occurrence-actions.ts";
import type { Plan, PlanDetails } from "../../../src/domain/plans/plan.ts";
import { NO_EVIDENCE } from "../../../src/domain/plans/plan-evidence.ts";
import { settlementOf } from "../../../src/domain/plans/plan-settlement.ts";
import { planTimeline } from "../../../src/domain/plans/plan-timeline.ts";
import {
  type SeededRandom,
  createSeededRandom,
} from "../../../src/domain/numbers/seeded-random.ts";
import { PREVIEW_SERIES_NAME } from "./preview-learning.ts";
import {
  PREVIEW_DAYS,
  PREVIEW_SEED,
  weekdayDaysAgo,
} from "./preview-period.ts";

export const PLAN_HISTORY_DAYS = 112;
export const VACUUM_PLAN = "Vacuum the flat";
export const PLANTS_PLAN = "Water the plants";
export const BATHROOM_PLAN = "Clean the bathroom";
export const SHEETS_PLAN = "Change the sheets";
export const DESK_PLAN = "Tidy the desk";
export const STRENGTH_PLAN = "Strength session";
export const EVENING_RUN_PLAN = "Evening run";
export const LONG_RUN_PLAN = "Long run";
export const READING_PLAN = "Weekly reading";
export const EPISODES_PLAN = "Weekly episodes";

const PLANS_SEED = PREVIEW_SEED + 4;
const PROJECTION_DAYS = 62;
const SIMULATED_PLAN_ID = 0;
const DAYS_PER_WEEK = 7;
const SHEETS_EVERY_DAYS = 14;
const SHEETS_LAST_DONE_DAYS_AGO = 16;
const SHEETS_FIRST_DONE_DAYS_AGO = 100;
const DESK_DONE_CHANCE = 0.8;
const DESK_DECLINE_CHANCE = 0.08;

type Details = Omit<PlanDetails, "link">;

interface Step {
  readonly daysAgo: number;
  readonly action: "done" | "decline" | "postpone";
  readonly untilDaysAgo?: number;
}

const done = (daysAgo: number): Step => ({ daysAgo, action: "done" });
const decline = (daysAgo: number): Step => ({ daysAgo, action: "decline" });
const postpone = (daysAgo: number, untilDaysAgo: number): Step => ({
  daysAgo,
  action: "postpone",
  untilDaysAgo,
});

function without(
  rows: readonly PlanOccurrence[],
  dueOn: CalendarDate,
): readonly PlanOccurrence[] {
  return rows.filter((row) => !calendarDatesEqual(row.dueOn, dueOn));
}

function settledUpTo(
  plan: Plan,
  stored: readonly PlanOccurrence[],
  today: CalendarDate,
): readonly PlanOccurrence[] {
  const settlement = settlementOf({
    plan,
    stored,
    evidence: NO_EVIDENCE,
    today,
    historyFrom: null,
  });
  const kept = settlement.removals.reduce(without, stored);
  return settlement.saves.reduce<readonly PlanOccurrence[]>(
    (rows, occurrence) => [...without(rows, occurrence.dueOn), occurrence],
    kept,
  );
}

function actionOf(step: Step, today: CalendarDate): OccurrenceAction {
  switch (step.action) {
    case "done":
      return { kind: "done", doneOn: addDays(today, -step.daysAgo) };
    case "decline":
      return { kind: "decline" };
    case "postpone":
      return {
        kind: "postpone",
        to: addDays(today, -(step.untilDaysAgo ?? step.daysAgo)),
      };
  }
}

function afterStep(
  plan: Plan,
  stored: readonly PlanOccurrence[],
  step: Step,
  today: CalendarDate,
): readonly PlanOccurrence[] {
  const on = addDays(today, -step.daysAgo);
  const settled = settledUpTo(plan, stored, on);
  const timeline = planTimeline({
    plan,
    stored: settled,
    evidence: NO_EVIDENCE,
    today: on,
    until: addDays(on, PROJECTION_DAYS),
    historyFrom: null,
  });
  const open = nextOpenOccurrence(timeline);
  if (open === null) {
    throw new Error(`The preview plan ${plan.name} has nothing open`);
  }
  const change = applyAction(
    { plan, timeline, evidence: NO_EVIDENCE, today: on },
    open.dueOn,
    actionOf(step, today),
  );
  if (!change.ok || change.value.kind !== "save") {
    throw new Error(
      `The preview plan ${plan.name} refuses the step of ${String(step.daysAgo)} days ago`,
    );
  }
  return [...without(settled, open.dueOn), change.value.occurrence];
}

function withHistory(
  details: Details,
  steps: readonly Step[],
  today: CalendarDate,
): DemoPlan {
  const activeFrom = startOf(steps, today);
  const plan: Plan = {
    id: SIMULATED_PLAN_ID,
    ...details,
    link: null,
    activeFrom,
    pausedOn: null,
    archivedOn: null,
  };
  const stored = [...steps]
    .sort((left, right) => right.daysAgo - left.daysAgo)
    .reduce<readonly PlanOccurrence[]>(
      (rows, step) => afterStep(plan, rows, step, today),
      [],
    );
  return {
    details,
    linkName: null,
    activeFrom,
    occurrences: settledUpTo(plan, stored, today),
  };
}

function fromEvidence(
  details: Details,
  linkName: string | null,
  activeFrom: CalendarDate,
): DemoPlan {
  return { details, linkName, activeFrom, occurrences: [] };
}

function weekly(
  name: string,
  daysAgoOffsets: readonly number[],
  today: CalendarDate,
): Details {
  return {
    category: "home",
    name,
    rhythm: {
      kind: "weekdays",
      weekdays: [
        ...new Set(
          daysAgoOffsets.map((offset) => weekdayDaysAgo(today, offset)),
        ),
      ].sort((left, right) => left - right),
      startMinute: null,
      endMinute: null,
    },
    targetKm: null,
  };
}

function scheduled(
  category: "gym" | "running",
  name: string,
  daysAgoOffsets: readonly number[],
  minutes: { readonly start: number; readonly end: number } | null,
  targetKm: number | null,
  today: CalendarDate,
): Details {
  return {
    category,
    name,
    rhythm: {
      kind: "weekdays",
      weekdays: [
        ...new Set(
          daysAgoOffsets.map((offset) => weekdayDaysAgo(today, offset)),
        ),
      ].sort((left, right) => left - right),
      startMinute: minutes?.start ?? null,
      endMinute: minutes?.end ?? null,
    },
    targetKm,
  };
}

function daysOnCycle(offset: number): readonly number[] {
  const days: number[] = [];
  for (
    let daysAgo = offset === 0 ? DAYS_PER_WEEK : offset;
    daysAgo <= PLAN_HISTORY_DAYS;
    daysAgo += DAYS_PER_WEEK
  ) {
    days.push(daysAgo);
  }
  return days;
}

function startOf(steps: readonly Step[], today: CalendarDate): CalendarDate {
  return addDays(today, -Math.max(...steps.map((step) => step.daysAgo)));
}

function vacuumSteps(): readonly Step[] {
  return [
    ...daysOnCycle(0).flatMap((daysAgo) =>
      daysAgo === 77 ? [] : [daysAgo === 49 ? decline(daysAgo) : done(daysAgo)],
    ),
    decline(0),
  ];
}

function plantsSteps(): readonly Step[] {
  const days = [...daysOnCycle(1), ...daysOnCycle(4)].filter(
    (daysAgo) => daysAgo > 1,
  );
  return [
    ...days.map((daysAgo) =>
      daysAgo === 39 ? decline(daysAgo) : done(daysAgo),
    ),
    postpone(1, 0),
  ];
}

function bathroomSteps(): readonly Step[] {
  return daysOnCycle(1)
    .filter((daysAgo) => daysAgo > 1 && daysAgo !== 57)
    .map(done);
}

function sheetsSteps(): readonly Step[] {
  const steps: Step[] = [];
  for (
    let daysAgo = SHEETS_LAST_DONE_DAYS_AGO;
    daysAgo <= SHEETS_FIRST_DONE_DAYS_AGO;
    daysAgo += SHEETS_EVERY_DAYS
  ) {
    steps.push(done(daysAgo));
  }
  return steps;
}

function deskSteps(random: SeededRandom): readonly Step[] {
  const steps: Step[] = [];
  for (let daysAgo = PLAN_HISTORY_DAYS; daysAgo > 0; daysAgo -= 1) {
    const roll = random.next();
    if (roll < DESK_DONE_CHANCE) {
      steps.push(done(daysAgo));
    } else if (roll < DESK_DONE_CHANCE + DESK_DECLINE_CHANCE) {
      steps.push(decline(daysAgo));
    }
  }
  return [...steps, done(0)];
}

export function generatePreviewPlans(today: CalendarDate): readonly DemoPlan[] {
  const random = createSeededRandom(PLANS_SEED);
  const firstWeekStart = addDays(today, -(PREVIEW_DAYS - DAYS_PER_WEEK));
  return [
    withHistory(weekly(VACUUM_PLAN, [0], today), vacuumSteps(), today),
    withHistory(weekly(PLANTS_PLAN, [1, 4], today), plantsSteps(), today),
    withHistory(weekly(BATHROOM_PLAN, [1], today), bathroomSteps(), today),
    withHistory(
      {
        category: "home",
        name: SHEETS_PLAN,
        rhythm: {
          kind: "interval",
          every: SHEETS_EVERY_DAYS / DAYS_PER_WEEK,
          unit: "weeks",
          toleranceDays: 3,
        },
        targetKm: null,
      },
      sheetsSteps(),
      today,
    ),
    withHistory(
      weekly(DESK_PLAN, [0, 1, 2, 3, 4, 5, 6], today),
      deskSteps(random),
      today,
    ),
    fromEvidence(
      scheduled(
        "gym",
        STRENGTH_PLAN,
        [0, 2, 4],
        { start: 7 * 60, end: 8 * 60 },
        null,
        today,
      ),
      null,
      firstWeekStart,
    ),
    fromEvidence(
      scheduled(
        "running",
        EVENING_RUN_PLAN,
        [0, 3],
        { start: 18 * 60 + 30, end: 19 * 60 + 30 },
        5,
        today,
      ),
      null,
      firstWeekStart,
    ),
    fromEvidence(
      scheduled("running", LONG_RUN_PLAN, [5], null, 10, today),
      null,
      firstWeekStart,
    ),
    fromEvidence(
      {
        category: "reading",
        name: READING_PLAN,
        rhythm: { kind: "goal", period: "week", unit: "pages", amount: 70 },
        targetKm: null,
      },
      null,
      firstWeekStart,
    ),
    fromEvidence(
      {
        category: "series",
        name: EPISODES_PLAN,
        rhythm: { kind: "goal", period: "week", unit: "episodes", amount: 3 },
        targetKm: null,
      },
      PREVIEW_SERIES_NAME,
      firstWeekStart,
    ),
  ];
}
