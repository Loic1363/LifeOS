import type {
  CalendarDateText,
  Plan,
  PlanOccurrence,
  PlanPeriod,
  PlanPreset,
  PlanRhythm,
  PlanStatisticsEntry,
  PlanStatisticsResponse,
} from "@lifeos/contracts";

export const PLANS_TODAY: CalendarDateText = "2026-11-18";

export const WEEK_START: CalendarDateText = "2026-11-16";
export const WEEK_END: CalendarDateText = "2026-11-22";

export function onWeekdays(
  weekdays: readonly number[],
  changes: Partial<Extract<PlanRhythm, { kind: "weekdays" }>> = {},
): PlanRhythm {
  return {
    kind: "weekdays",
    weekdays: [...weekdays],
    everyWeeks: 1,
    startTime: null,
    endTime: null,
    endsOn: null,
    ...changes,
  };
}

export function timesA(
  amount: number,
  period: "week" | "month" = "week",
  everyWeeks = 1,
): PlanRhythm {
  return { kind: "frequency", period, everyWeeks, unit: "times", amount };
}

export const HUNDRED_PAGES_A_WEEK: PlanRhythm = {
  kind: "frequency",
  period: "week",
  everyWeeks: 1,
  unit: "pages",
  amount: 100,
};

export const OPEN_ACTIONS: PlanOccurrence["actions"] = [
  "done",
  "decline",
  "postpone",
];

export function planOccurrence(
  overrides: Partial<PlanOccurrence> = {},
): PlanOccurrence {
  const dueOn = overrides.dueOn ?? PLANS_TODAY;
  const plannedOn = overrides.plannedOn ?? dueOn;
  return {
    planId: 1,
    category: "home",
    title: "Vacuum",
    dueOn,
    plannedOn,
    shownOn: plannedOn,
    windowStart: dueOn,
    windowEnd: dueOn,
    state: "planned",
    doneOn: null,
    declinedOn: null,
    resolvedBy: null,
    postponedFrom: null,
    onAnyDay: false,
    startTime: null,
    endTime: null,
    targetKm: null,
    goal: null,
    routineId: null,
    actions: OPEN_ACTIONS,
    doneWithin: { from: dueOn, to: dueOn },
    postponeWithin: { from: dueOn, to: dueOn },
    ...overrides,
  };
}

export function timeOfTheWeek(
  overrides: Partial<PlanOccurrence> = {},
): PlanOccurrence {
  return planOccurrence({
    dueOn: WEEK_START,
    plannedOn: WEEK_END,
    shownOn: WEEK_END,
    windowStart: WEEK_START,
    windowEnd: WEEK_END,
    onAnyDay: true,
    actions: ["done", "decline"],
    doneWithin: { from: WEEK_START, to: PLANS_TODAY },
    postponeWithin: null,
    ...overrides,
  });
}

export function planPeriod(overrides: Partial<PlanPeriod> = {}): PlanPeriod {
  const planId = overrides.planId ?? 7;
  const title = overrides.title ?? "Stretching";
  const category = overrides.category ?? "other";
  return {
    planId,
    category,
    title,
    from: WEEK_START,
    to: WEEK_END,
    unit: "times",
    target: 3,
    amount: 1,
    percent: 33,
    declined: 0,
    missed: 0,
    standing: "open",
    reachedOn: null,
    toActOn: timeOfTheWeek({
      planId,
      title,
      category,
      dueOn: "2026-11-17",
    }),
    ...overrides,
  };
}

export function plan(overrides: Partial<Plan> = {}): Plan {
  const id = overrides.id ?? 1;
  const name = overrides.name ?? "Vacuum";
  const category = overrides.category ?? "home";
  return {
    id,
    category,
    name,
    link: null,
    linkName: null,
    rhythm: onWeekdays([3]),
    targetKm: null,
    status: "active",
    activeFrom: "2026-10-01",
    pausedOn: null,
    archivedOn: null,
    next: planOccurrence({ planId: id, title: name, category }),
    period: null,
    streak: { current: 3, best: 5 },
    recent: [
      {
        dueOn: "2026-10-28",
        shownOn: "2026-10-28",
        state: "missed",
        postponed: false,
      },
      {
        dueOn: "2026-11-04",
        shownOn: "2026-11-04",
        state: "done",
        postponed: false,
      },
      {
        dueOn: "2026-11-11",
        shownOn: "2026-11-12",
        state: "done",
        postponed: true,
      },
    ],
    ...overrides,
  };
}

export function vacuumPlan(overrides: Partial<Plan> = {}): Plan {
  return plan({
    next: planOccurrence({
      doneWithin: { from: PLANS_TODAY, to: PLANS_TODAY },
      postponeWithin: { from: PLANS_TODAY, to: "2026-11-24" },
    }),
    ...overrides,
  });
}

export function sheetsPlan(overrides: Partial<Plan> = {}): Plan {
  const period = planPeriod({
    planId: 2,
    category: "home",
    title: "Change the sheets",
    from: "2026-11-09",
    target: 1,
    amount: 0,
    percent: 0,
    toActOn: timeOfTheWeek({
      planId: 2,
      title: "Change the sheets",
      dueOn: "2026-11-09",
      windowStart: "2026-11-09",
      doneWithin: { from: "2026-11-09", to: PLANS_TODAY },
    }),
  });
  return plan({
    id: 2,
    name: "Change the sheets",
    rhythm: timesA(1, "week", 2),
    next: period.toActOn,
    period,
    streak: { current: 0, best: 2 },
    recent: [],
    ...overrides,
  });
}

export function stretchingPlan(overrides: Partial<Plan> = {}): Plan {
  const period = planPeriod();
  return plan({
    id: 7,
    category: "other",
    name: "Stretching",
    rhythm: timesA(3),
    next: period.toActOn,
    period,
    streak: { current: 1, best: 4 },
    recent: [],
    ...overrides,
  });
}

export function gymPlan(): Plan {
  return plan({
    id: 3,
    category: "gym",
    name: "Home routine",
    link: { kind: "routine", id: 4 },
    linkName: "Home routine",
    rhythm: onWeekdays([1, 3, 5], { startTime: "18:30", endTime: "19:30" }),
    next: planOccurrence({
      planId: 3,
      category: "gym",
      title: "Home routine",
      startTime: "18:30",
      endTime: "19:30",
      routineId: 4,
    }),
    streak: { current: 6, best: 6 },
    recent: [],
  });
}

export function longRunPlan(): Plan {
  return plan({
    id: 4,
    category: "running",
    name: "Long run",
    rhythm: onWeekdays([7]),
    targetKm: 8,
    next: planOccurrence({
      planId: 4,
      category: "running",
      title: "Long run",
      dueOn: "2026-11-22",
      targetKm: 8,
      actions: ["decline", "postpone"],
      doneWithin: null,
      postponeWithin: { from: PLANS_TODAY, to: "2026-11-28" },
    }),
    streak: { current: 0, best: 0 },
    recent: [],
  });
}

export function readingGoalPlan(overrides: Partial<Plan> = {}): Plan {
  const result = planOccurrence({
    planId: 5,
    category: "reading",
    title: "Weekly reading",
    dueOn: WEEK_END,
    windowStart: WEEK_START,
    windowEnd: WEEK_END,
    goal: {
      period: "week",
      unit: "pages",
      target: 100,
      amount: 40,
      percent: 40,
    },
    actions: ["done", "decline"],
    doneWithin: { from: WEEK_START, to: PLANS_TODAY },
    postponeWithin: null,
  });
  return plan({
    id: 5,
    category: "reading",
    name: "Weekly reading",
    rhythm: HUNDRED_PAGES_A_WEEK,
    next: result,
    period: planPeriod({
      planId: 5,
      category: "reading",
      title: "Weekly reading",
      unit: "pages",
      target: 100,
      amount: 40,
      percent: 40,
      toActOn: result,
    }),
    streak: { current: 2, best: 4 },
    recent: [],
    ...overrides,
  });
}

export function archivedPlan(): Plan {
  return plan({
    id: 6,
    name: "Water the plants",
    status: "archived",
    archivedOn: "2026-11-10",
    next: null,
    recent: [],
  });
}

export const HOME_PRESETS: readonly PlanPreset[] = [
  {
    key: "tidy-the-room",
    category: "home",
    name: "Tidy the room",
    link: null,
    rhythm: timesA(1),
    targetKm: null,
  },
  {
    key: "vacuum",
    category: "home",
    name: "Vacuum",
    link: null,
    rhythm: timesA(1, "week", 2),
    targetKm: null,
  },
  {
    key: "clean",
    category: "home",
    name: "Clean",
    link: null,
    rhythm: timesA(1, "week", 2),
    targetKm: null,
  },
  {
    key: "change-the-sheets",
    category: "home",
    name: "Change the sheets",
    link: null,
    rhythm: timesA(1, "month"),
    targetKm: null,
  },
];

function statisticsEntry(
  overrides: Partial<PlanStatisticsEntry>,
): PlanStatisticsEntry {
  return {
    id: 1,
    category: "home",
    name: "Vacuum",
    linkName: null,
    status: "active",
    rhythm: onWeekdays([3]),
    counts: { done: 9, declined: 1, missed: 2, postponed: 3 },
    rates: { success: 0.75, declined: 1 / 12, missed: 1 / 6 },
    streak: { current: 3, best: 5 },
    periods: [],
    ...overrides,
  };
}

export function planStatistics(weeks = 12): PlanStatisticsResponse {
  return {
    today: PLANS_TODAY,
    weeks,
    from: "2026-08-27",
    to: PLANS_TODAY,
    overall: {
      counts: { done: 30, declined: 4, missed: 6, postponed: 5 },
      rates: { success: 0.75, declined: 0.1, missed: 0.15 },
      bestStreak: 9,
      bestWeekday: 3,
      weekdays: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        done: weekday === 3 ? 8 : 3,
        settled: weekday === 3 ? 8 : 5,
      })),
      weeks: [
        {
          weekStart: "2026-11-02",
          done: 5,
          declined: 1,
          missed: 0,
          postponed: 1,
        },
        {
          weekStart: "2026-11-09",
          done: 4,
          declined: 0,
          missed: 2,
          postponed: 0,
        },
        {
          weekStart: "2026-11-16",
          done: 2,
          declined: 0,
          missed: 0,
          postponed: 1,
        },
      ],
    },
    plans: [
      statisticsEntry({}),
      statisticsEntry({
        id: 5,
        category: "reading",
        name: "Weekly reading",
        rhythm: HUNDRED_PAGES_A_WEEK,
        counts: { done: 2, declined: 0, missed: 1, postponed: 0 },
        rates: { success: 2 / 3, declined: 0, missed: 1 / 3 },
        streak: { current: 2, best: 2 },
        periods: [
          {
            periodStart: "2026-11-02",
            periodEnd: "2026-11-08",
            amount: 60,
            target: 100,
            state: "missed",
          },
          {
            periodStart: "2026-11-09",
            periodEnd: "2026-11-15",
            amount: 120,
            target: 100,
            state: "done",
          },
        ],
      }),
    ],
  };
}

export function emptyPlanStatistics(weeks = 12): PlanStatisticsResponse {
  return {
    today: PLANS_TODAY,
    weeks,
    from: "2026-08-27",
    to: PLANS_TODAY,
    overall: {
      counts: { done: 0, declined: 0, missed: 0, postponed: 0 },
      rates: { success: null, declined: null, missed: null },
      bestStreak: 0,
      bestWeekday: null,
      weekdays: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        done: 0,
        settled: 0,
      })),
      weeks: [],
    },
    plans: [],
  };
}
