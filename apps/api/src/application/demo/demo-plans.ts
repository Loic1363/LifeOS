import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
  compareCalendarDates,
  daysBetween,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  isoWeekOf,
  isoWeekStart,
  isoWeekday,
} from "../../domain/calendar/iso-week.js";
import type { PlanOccurrence } from "../../domain/plans/occurrence.js";
import {
  type OccurrenceAction,
  applyAction,
  nextOpenOccurrence,
} from "../../domain/plans/occurrence-actions.js";
import type { Plan, PlanDetails } from "../../domain/plans/plan.js";
import { NO_EVIDENCE } from "../../domain/plans/plan-evidence.js";
import { PLAN_PRESETS } from "../../domain/plans/plan-presets.js";
import { settlementOf } from "../../domain/plans/plan-settlement.js";
import { planTimeline } from "../../domain/plans/plan-timeline.js";
import { DEMO_GYM_WEEKS, DEMO_HOME_ROUTINE } from "./demo-gym.js";

export const DEMO_PLAN_WEEKS = DEMO_GYM_WEEKS;
export const DEMO_GOAL_WEEKS = 5;

export interface DemoPlan {
  readonly details: Omit<PlanDetails, "link">;
  readonly linkName: string | null;
  readonly activeFrom: CalendarDate;
  readonly occurrences: readonly PlanOccurrence[];
}

interface DemoStep {
  readonly daysAgo: number;
  readonly action: "done" | "decline" | "postpone";
  readonly untilDaysAgo?: number;
}

const DAYS_PER_WEEK = 7;
const PROJECTION_DAYS = 62;
const SIMULATED_PLAN_ID = 0;

const done = (daysAgo: number): DemoStep => ({ daysAgo, action: "done" });
const decline = (daysAgo: number): DemoStep => ({ daysAgo, action: "decline" });
const postpone = (daysAgo: number, untilDaysAgo: number): DemoStep => ({
  daysAgo,
  action: "postpone",
  untilDaysAgo,
});

const TIDY_STEPS = [
  done(84),
  done(73),
  done(64),
  done(52),
  decline(42),
  done(31),
  done(20),
  done(10),
];
const VACUUM_STEPS = [done(80), done(62), done(46), done(22)];
const CLEAN_STEPS = [
  done(77),
  done(63),
  done(47),
  done(34),
  decline(20),
  done(6),
];
const PLANTS_STARTED_DAYS_AGO = 28;
const PLANTS_STEPS = [done(28), done(21), decline(14), postpone(7, 6), done(6)];

function presetOf(key: string): Omit<PlanDetails, "link"> {
  const preset = PLAN_PRESETS.find((candidate) => candidate.key === key);
  if (preset === undefined) {
    throw new Error(`The demo plans name an unknown preset: ${key}`);
  }
  return {
    category: preset.category,
    name: preset.name,
    rhythm: preset.rhythm,
    targetKm: preset.targetKm,
  };
}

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

function actionOf(step: DemoStep, today: CalendarDate): OccurrenceAction {
  const on = addDays(today, -step.daysAgo);
  switch (step.action) {
    case "done":
      return { kind: "done", doneOn: on };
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
  step: DemoStep,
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
    throw new Error(`The demo plan ${plan.name} has nothing open`);
  }
  const change = applyAction(
    { plan, timeline, evidence: NO_EVIDENCE, today: on },
    open.dueOn,
    actionOf(step, today),
  );
  if (!change.ok || change.value.kind !== "save") {
    throw new Error(
      `The demo plan ${plan.name} refuses the step of ${String(step.daysAgo)} days ago`,
    );
  }
  return [...without(settled, open.dueOn), change.value.occurrence];
}

function historyOf(
  details: Omit<PlanDetails, "link">,
  activeFrom: CalendarDate,
  steps: readonly DemoStep[],
  today: CalendarDate,
): readonly PlanOccurrence[] {
  const plan: Plan = {
    id: SIMULATED_PLAN_ID,
    ...details,
    link: null,
    activeFrom,
    pausedOn: null,
    archivedOn: null,
  };
  const stored = steps.reduce<readonly PlanOccurrence[]>(
    (rows, step) => afterStep(plan, rows, step, today),
    [],
  );
  return settledUpTo(plan, stored, today);
}

function firstDaysOfMonthsBetween(
  after: CalendarDate,
  until: CalendarDate,
): readonly CalendarDate[] {
  const days: CalendarDate[] = [];
  for (
    let first = unsafeCalendarDate(after.year, after.month, 1);
    compareCalendarDates(first, until) <= 0;
    first =
      first.month === 12
        ? unsafeCalendarDate(first.year + 1, 1, 1)
        : unsafeCalendarDate(first.year, first.month + 1, 1)
  ) {
    if (compareCalendarDates(first, after) > 0) {
      days.push(first);
    }
  }
  return days;
}

function homePlan(
  key: string,
  startedDaysAgo: number,
  steps: readonly DemoStep[],
  today: CalendarDate,
): DemoPlan {
  const details = presetOf(key);
  const activeFrom = addDays(today, -startedDaysAgo);
  return {
    details,
    linkName: null,
    activeFrom,
    occurrences: historyOf(details, activeFrom, steps, today),
  };
}

function plantsPlan(today: CalendarDate): DemoPlan {
  const activeFrom = addDays(today, -PLANTS_STARTED_DAYS_AGO);
  const details: Omit<PlanDetails, "link"> = {
    category: "home",
    name: "Water the plants",
    rhythm: {
      kind: "weekdays",
      weekdays: [isoWeekday(today)],
      everyWeeks: 1,
      startMinute: null,
      endMinute: null,
      endsOn: null,
    },
    targetKm: null,
  };
  return {
    details,
    linkName: null,
    activeFrom,
    occurrences: historyOf(details, activeFrom, PLANTS_STEPS, today),
  };
}

function sheetsPlan(today: CalendarDate): DemoPlan {
  const activeFrom = addDays(today, -DEMO_PLAN_WEEKS * DAYS_PER_WEEK);
  const steps = firstDaysOfMonthsBetween(activeFrom, addDays(today, -1)).map(
    (first) => done(daysBetween(first, today) - 1),
  );
  const details = presetOf("change-the-sheets");
  return {
    details,
    linkName: null,
    activeFrom,
    occurrences: historyOf(details, activeFrom, steps, today),
  };
}

export function generateDemoPlans(
  today: CalendarDate,
  seriesName: string,
): readonly DemoPlan[] {
  const sinceTheGymWeeks = addDays(today, -DEMO_PLAN_WEEKS * DAYS_PER_WEEK);
  const firstGoalWeek = isoWeekStart(
    isoWeekOf(addDays(today, -DEMO_GOAL_WEEKS * DAYS_PER_WEEK)),
  );
  const derived = (
    details: Omit<PlanDetails, "link">,
    linkName: string | null,
    activeFrom: CalendarDate,
  ): DemoPlan => ({ details, linkName, activeFrom, occurrences: [] });
  return [
    homePlan("tidy-the-room", 84, TIDY_STEPS, today),
    homePlan("vacuum", 80, VACUUM_STEPS, today),
    homePlan("clean", 77, CLEAN_STEPS, today),
    sheetsPlan(today),
    plantsPlan(today),
    derived(
      {
        category: "gym",
        name: DEMO_HOME_ROUTINE,
        rhythm: {
          kind: "weekdays",
          weekdays: [1, 3, 5],
          everyWeeks: 1,
          startMinute: 18 * 60 + 30,
          endMinute: 19 * 60 + 30,
          endsOn: null,
        },
        targetKm: null,
      },
      DEMO_HOME_ROUTINE,
      sinceTheGymWeeks,
    ),
    derived(
      {
        category: "running",
        name: "Long run",
        rhythm: {
          kind: "weekdays",
          weekdays: [7],
          everyWeeks: 1,
          startMinute: null,
          endMinute: null,
          endsOn: null,
        },
        targetKm: 8,
      },
      null,
      firstGoalWeek,
    ),
    derived(
      {
        category: "reading",
        name: "Weekly reading",
        rhythm: {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "pages",
          amount: 100,
        },
        targetKm: null,
      },
      null,
      firstGoalWeek,
    ),
    derived(
      {
        category: "series",
        name: "Weekly episodes",
        rhythm: {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "episodes",
          amount: 5,
        },
        targetKm: null,
      },
      seriesName,
      firstGoalWeek,
    ),
  ];
}
