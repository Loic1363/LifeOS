import { describe, expect, it } from "vitest";
import {
  AUTOMATIC_SOURCES,
  OCCURRENCE_KINDS,
  occurrenceSchema,
} from "../calendar/calendar.js";
import {
  PLAN_CATEGORIES,
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_LINK_KIND_BY_CATEGORY,
  PLAN_NEXT_DATES_SHOWN,
  PLAN_RHYTHM_KINDS,
  newPlanInputSchema,
  planDayResponseSchema,
  planInputSchema,
  planOccurrenceActionInputSchema,
  planOccurrencePathSchema,
  planOccurrenceSchema,
  planPeriodSchema,
  planPreviewInputSchema,
  planPreviewResponseSchema,
  planRhythmSchema,
  planSchema,
  planStatisticsQuerySchema,
  planStatisticsResponseSchema,
  planStatusInputSchema,
} from "./plans.js";

const ONCE_A_WEEK = {
  kind: "frequency",
  period: "week",
  everyWeeks: 1,
  unit: "times",
  amount: 1,
};

const TIDY = {
  category: "home",
  name: "Tidy the room",
  rhythm: ONCE_A_WEEK,
};

const ON_TUESDAY_AND_FRIDAY = {
  kind: "weekdays",
  weekdays: [2, 5],
  everyWeeks: 2,
  startTime: "19:00",
  endTime: "20:00",
  endsOn: "2027-01-31",
};

const OCCURRENCE = {
  planId: 1,
  category: "gym",
  title: "Home routine",
  dueOn: "2026-12-01",
  plannedOn: "2026-12-03",
  shownOn: "2026-12-03",
  windowStart: "2026-12-01",
  windowEnd: "2026-12-03",
  state: "postponed",
  doneOn: null,
  declinedOn: null,
  resolvedBy: "manual",
  postponedFrom: "2026-12-01",
  onAnyDay: false,
  startTime: "19:00",
  endTime: "20:00",
  targetKm: null,
  goal: null,
  routineId: 4,
  actions: ["done", "decline", "postpone", "reset"],
  doneWithin: { from: "2026-12-01", to: "2026-12-02" },
  postponeWithin: { from: "2026-12-02", to: "2026-12-07" },
};

const TIME_OF_THE_WEEK = {
  ...OCCURRENCE,
  planId: 7,
  category: "other",
  title: "Stretching",
  dueOn: "2026-12-01",
  plannedOn: "2026-12-06",
  shownOn: "2026-12-06",
  windowStart: "2026-11-30",
  windowEnd: "2026-12-06",
  state: "planned",
  resolvedBy: null,
  postponedFrom: null,
  onAnyDay: true,
  startTime: null,
  endTime: null,
  routineId: null,
  actions: ["done", "decline"],
  doneWithin: { from: "2026-11-30", to: "2026-12-02" },
  postponeWithin: null,
};

const PERIOD = {
  planId: 7,
  category: "other",
  title: "Stretching",
  from: "2026-11-30",
  to: "2026-12-06",
  unit: "times",
  target: 3,
  amount: 1,
  percent: 33,
  declined: 0,
  missed: 0,
  standing: "open",
  reachedOn: null,
  toActOn: TIME_OF_THE_WEEK,
};

function issuePaths(
  schema: { safeParse: (value: unknown) => unknown },
  value: unknown,
): readonly string[] {
  const result = schema.safeParse(value) as
    | { success: true }
    | {
        success: false;
        error: { issues: readonly { path: readonly PropertyKey[] }[] };
      };
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

function without(
  value: Readonly<Record<string, unknown>>,
  field: string,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).filter(([name]) => name !== field),
  );
}

describe("planInputSchema", () => {
  it("takes a routine without a link, a distance or a start day unless told otherwise", () => {
    expect(planInputSchema.parse(TIDY)).toEqual({
      ...TIDY,
      link: null,
      targetKm: null,
    });
    expect(newPlanInputSchema.parse(TIDY).startsOn).toBeNull();
    expect(
      newPlanInputSchema.parse({ ...TIDY, startsOn: "2026-12-05" }).startsOn,
    ).toBe("2026-12-05");
  });

  it("refuses an empty or long name, an unknown category and unknown fields", () => {
    expect(issuePaths(planInputSchema, { ...TIDY, name: "" })).toEqual([
      "name",
    ]);
    expect(
      issuePaths(planInputSchema, { ...TIDY, name: "x".repeat(61) }),
    ).toEqual(["name"]);
    expect(
      issuePaths(planInputSchema, { ...TIDY, category: "garden" }),
    ).toEqual(["category"]);
    expect(issuePaths(planInputSchema, { ...TIDY, colour: "blue" })).toEqual([
      "",
    ]);
    expect(
      issuePaths(planInputSchema, { ...TIDY, startsOn: "2026-12-05" }),
    ).toEqual([""]);
  });

  it("knows six categories, the last one for what fits nowhere else", () => {
    expect(PLAN_CATEGORIES).toEqual([
      "home",
      "gym",
      "running",
      "reading",
      "series",
      "other",
    ]);
    expect(
      planInputSchema.parse({ ...TIDY, category: "other", name: "Stretching" })
        .category,
    ).toBe("other");
  });
});

describe("planRhythmSchema", () => {
  it("knows two rhythms: fixed days and a frequency", () => {
    expect(PLAN_RHYTHM_KINDS).toEqual(["weekdays", "frequency"]);
    expect(planRhythmSchema.parse(ON_TUESDAY_AND_FRIDAY)).toEqual(
      ON_TUESDAY_AND_FRIDAY,
    );
    for (const rhythm of [
      ONCE_A_WEEK,
      { ...ONCE_A_WEEK, everyWeeks: 4, amount: 3 },
      { ...ONCE_A_WEEK, period: "month", unit: "books", amount: 2 },
      { ...ONCE_A_WEEK, unit: "kilometres", amount: 20.5 },
    ]) {
      expect(planRhythmSchema.parse(rhythm)).toEqual(rhythm);
    }
  });

  it("repeats fixed days every week, with no time and no last day, unless told otherwise", () => {
    expect(
      planRhythmSchema.parse({ kind: "weekdays", weekdays: [2, 4] }),
    ).toEqual({
      kind: "weekdays",
      weekdays: [2, 4],
      everyWeeks: 1,
      startTime: null,
      endTime: null,
      endsOn: null,
    });
  });

  it("counts a frequency over one week unless told otherwise", () => {
    expect(
      planRhythmSchema.parse({
        kind: "frequency",
        period: "week",
        unit: "pages",
        amount: 70,
      }),
    ).toEqual({
      kind: "frequency",
      period: "week",
      everyWeeks: 1,
      unit: "pages",
      amount: 70,
    });
  });

  it("refuses a weekday outside 1 to 7, no weekday, a time or a last day that is not one", () => {
    expect(
      issuePaths(planRhythmSchema, { kind: "weekdays", weekdays: [8] }),
    ).toEqual(["weekdays.0"]);
    expect(
      issuePaths(planRhythmSchema, { kind: "weekdays", weekdays: [0] }),
    ).toEqual(["weekdays.0"]);
    expect(
      issuePaths(planRhythmSchema, { kind: "weekdays", weekdays: [] }),
    ).toEqual(["weekdays"]);
    expect(
      issuePaths(planRhythmSchema, {
        kind: "weekdays",
        weekdays: [2],
        startTime: "7pm",
      }),
    ).toEqual(["startTime"]);
    expect(
      issuePaths(planRhythmSchema, {
        kind: "weekdays",
        weekdays: [2],
        endsOn: "next month",
      }),
    ).toEqual(["endsOn"]);
  });

  it("repeats fixed days every 1 to 12 weeks, and a frequency every 1 to 4 weeks", () => {
    const fixed = { kind: "weekdays", weekdays: [1] };

    expect(
      planRhythmSchema.safeParse({ ...fixed, everyWeeks: 12 }).success,
    ).toBe(true);
    for (const everyWeeks of [0, 13, 1.5]) {
      expect(issuePaths(planRhythmSchema, { ...fixed, everyWeeks })).toEqual([
        "everyWeeks",
      ]);
    }
    expect(
      planRhythmSchema.safeParse({ ...ONCE_A_WEEK, everyWeeks: 4 }).success,
    ).toBe(true);
    for (const everyWeeks of [0, 5, 2.5]) {
      expect(
        issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, everyWeeks }),
      ).toEqual(["everyWeeks"]);
    }
  });

  it("refuses an amount of zero or above ten thousand, an unknown unit and an unknown period", () => {
    expect(issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, amount: 0 })).toEqual(
      ["amount"],
    );
    expect(
      issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, amount: 10_001 }),
    ).toEqual(["amount"]);
    expect(
      issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, unit: "minutes" }),
    ).toEqual(["unit"]);
    expect(
      issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, period: "year" }),
    ).toEqual(["period"]);
  });

  it("refuses the fields of the other rhythm", () => {
    expect(
      issuePaths(planRhythmSchema, { ...ONCE_A_WEEK, weekdays: [1] }),
    ).toEqual([""]);
    expect(
      issuePaths(planRhythmSchema, {
        kind: "weekdays",
        weekdays: [1],
        amount: 3,
      }),
    ).toEqual([""]);
  });

  it("no longer knows an interval, a day of the month, a goal or a tolerance", () => {
    for (const rhythm of [
      { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
      { kind: "monthly", dayOfMonth: 31, toleranceDays: 0 },
      { kind: "goal", period: "week", unit: "pages", amount: 100 },
      { kind: "yearly" },
    ]) {
      expect(issuePaths(planRhythmSchema, rhythm)).toEqual(["kind"]);
    }
    expect(
      issuePaths(planRhythmSchema, {
        kind: "weekdays",
        weekdays: [1],
        toleranceDays: 2,
      }),
    ).toEqual([""]);
  });
});

describe("the units and links of each category", () => {
  it("count every category in times, and add the units of running, reading and series", () => {
    expect(PLAN_GOAL_UNITS_BY_CATEGORY).toEqual({
      home: ["times"],
      gym: ["times"],
      running: ["times", "kilometres"],
      reading: ["times", "pages", "books"],
      series: ["times", "episodes"],
      other: ["times"],
    });
  });

  it("link a gym routine to a workout routine, a reading one to a book and a series one to a series", () => {
    expect(PLAN_LINK_KIND_BY_CATEGORY).toEqual({
      home: null,
      gym: "routine",
      running: null,
      reading: "book",
      series: "series",
      other: null,
    });
  });
});

describe("the status and the actions", () => {
  it("know active, paused and archived", () => {
    for (const status of ["active", "paused", "archived"]) {
      expect(planStatusInputSchema.safeParse({ status }).success).toBe(true);
    }
    expect(issuePaths(planStatusInputSchema, { status: "deleted" })).toEqual([
      "status",
    ]);
  });

  it("take an action with its optional day", () => {
    expect(planOccurrenceActionInputSchema.parse({ action: "done" })).toEqual({
      action: "done",
      doneOn: null,
      to: null,
    });
    expect(
      planOccurrenceActionInputSchema.parse({
        action: "postpone",
        to: "2026-12-03",
      }).to,
    ).toBe("2026-12-03");
    expect(
      issuePaths(planOccurrenceActionInputSchema, { action: "archive" }),
    ).toEqual(["action"]);
    expect(
      issuePaths(planOccurrenceActionInputSchema, {
        action: "done",
        doneOn: "yesterday",
      }),
    ).toEqual(["doneOn"]);
  });

  it("address an occurrence by its plan and its due date", () => {
    expect(
      planOccurrencePathSchema.safeParse({ id: "12", dueOn: "2026-12-01" })
        .success,
    ).toBe(true);
    expect(
      issuePaths(planOccurrencePathSchema, { id: "0", dueOn: "tuesday" }),
    ).toEqual(["id", "dueOn"]);
  });

  it("ask the statistics of a number of weeks", () => {
    expect(planStatisticsQuerySchema.parse({})).toEqual({});
    expect(planStatisticsQuerySchema.parse({ weeks: "26" })).toEqual({
      weeks: "26",
    });
    expect(issuePaths(planStatisticsQuerySchema, { weeks: "many" })).toEqual([
      "weeks",
    ]);
  });
});

describe("the preview of a routine", () => {
  it("takes the fields of a routine, and the routine being edited when there is one", () => {
    expect(planPreviewInputSchema.parse(TIDY)).toEqual({
      ...TIDY,
      link: null,
      targetKm: null,
      planId: null,
    });
    expect(planPreviewInputSchema.parse({ ...TIDY, planId: 3 }).planId).toBe(3);
    expect(
      planPreviewInputSchema.parse({
        ...TIDY,
        rhythm: { kind: "weekdays", weekdays: [2, 5] },
      }).rhythm,
    ).toMatchObject({ kind: "weekdays", weekdays: [2, 5], everyWeeks: 1 });
  });

  it("refuses an identifier that is not one, a start day and a rhythm that cannot be", () => {
    expect(issuePaths(planPreviewInputSchema, { ...TIDY, planId: 0 })).toEqual([
      "planId",
    ]);
    expect(
      issuePaths(planPreviewInputSchema, { ...TIDY, startsOn: "2026-12-05" }),
    ).toEqual([""]);
    expect(
      issuePaths(planPreviewInputSchema, {
        ...TIDY,
        rhythm: { kind: "weekdays", weekdays: [] },
      }),
    ).toEqual(["rhythm.weekdays"]);
  });

  it("answers with the next dates of fixed days, or the next periods of a frequency", () => {
    const dates = {
      dates: [
        "2026-12-01",
        "2026-12-04",
        "2026-12-08",
        "2026-12-11",
        "2026-12-15",
      ],
      periods: [],
    };
    const periods = {
      dates: [],
      periods: [
        { from: "2026-11-30", to: "2026-12-06", amount: 3 },
        { from: "2026-12-07", to: "2026-12-13", amount: 3 },
      ],
    };

    expect(PLAN_NEXT_DATES_SHOWN).toBe(5);
    expect(planPreviewResponseSchema.parse(dates)).toEqual(dates);
    expect(planPreviewResponseSchema.parse(periods)).toEqual(periods);
    expect(issuePaths(planPreviewResponseSchema, { dates: [] })).toEqual([
      "periods",
    ]);
    expect(
      issuePaths(planPreviewResponseSchema, {
        dates: ["soon"],
        periods: [{ from: "2026-11-30", to: "2026-12-06", amount: 0 }],
      }),
    ).toEqual(["dates.0", "periods.0.amount"]);
  });
});

describe("the answers", () => {
  it("describe an occurrence with its state, its window and what it can take", () => {
    expect(planOccurrenceSchema.parse(OCCURRENCE)).toEqual(OCCURRENCE);
    expect(
      issuePaths(planOccurrenceSchema, { ...OCCURRENCE, state: "late" }),
    ).toEqual(["state"]);
    expect(
      planOccurrenceSchema.parse({
        ...OCCURRENCE,
        goal: {
          period: "week",
          unit: "pages",
          target: 100,
          amount: 62,
          percent: 62,
        },
      }).goal?.percent,
    ).toBe(62);
  });

  it("say whether an occurrence can be done on any day of its period", () => {
    expect(planOccurrenceSchema.parse(TIME_OF_THE_WEEK)).toEqual(
      TIME_OF_THE_WEEK,
    );
    expect(
      issuePaths(planOccurrenceSchema, without(OCCURRENCE, "onAnyDay")),
    ).toEqual(["onAnyDay"]);
    expect(
      issuePaths(planOccurrenceSchema, { ...OCCURRENCE, onAnyDay: "yes" }),
    ).toEqual(["onAnyDay"]);
  });

  it("no longer say since when an occurrence is overdue", () => {
    expect(
      issuePaths(planOccurrenceSchema, { ...OCCURRENCE, overdueSince: null }),
    ).toEqual([""]);
  });

  it("carry the day an occurrence was declined, or nothing", () => {
    const declined = {
      ...OCCURRENCE,
      state: "declined",
      plannedOn: "2026-12-11",
      shownOn: "2026-12-11",
      declinedOn: "2026-12-07",
    };

    expect(planOccurrenceSchema.parse(declined)).toEqual(declined);
    expect(
      issuePaths(planOccurrenceSchema, { ...declined, declinedOn: "today" }),
    ).toEqual(["declinedOn"]);
    expect(
      issuePaths(planOccurrenceSchema, without(OCCURRENCE, "declinedOn")),
    ).toEqual(["declinedOn"]);
  });

  it("describe a period with its target, what was done, declined and missed, the day it was reached and the occurrence to act on", () => {
    expect(planPeriodSchema.parse(PERIOD)).toEqual(PERIOD);
    expect(
      planPeriodSchema.parse({
        ...PERIOD,
        amount: 3,
        standing: "done",
        reachedOn: "2026-12-03",
        toActOn: null,
      }).reachedOn,
    ).toBe("2026-12-03");
    for (const standing of ["open", "done", "declined", "missed"]) {
      expect(
        planPeriodSchema.safeParse({ ...PERIOD, standing, toActOn: null })
          .success,
      ).toBe(true);
    }
    expect(
      planPeriodSchema.parse({
        ...PERIOD,
        unit: "pages",
        target: 100,
        amount: 120,
        percent: 120,
      }).percent,
    ).toBe(120);
  });

  it("refuse a period with an unknown standing, a negative count or a missing field", () => {
    expect(
      issuePaths(planPeriodSchema, { ...PERIOD, standing: "late" }),
    ).toEqual(["standing"]);
    expect(issuePaths(planPeriodSchema, { ...PERIOD, missed: -1 })).toEqual([
      "missed",
    ]);
    expect(issuePaths(planPeriodSchema, { ...PERIOD, declined: 0.5 })).toEqual([
      "declined",
    ]);
    expect(issuePaths(planPeriodSchema, without(PERIOD, "toActOn"))).toEqual([
      "toActOn",
    ]);
    expect(issuePaths(planPeriodSchema, without(PERIOD, "reachedOn"))).toEqual([
      "reachedOn",
    ]);
    expect(
      issuePaths(planPeriodSchema, { ...PERIOD, reachedOn: "3 Dec" }),
    ).toEqual(["reachedOn"]);
    expect(issuePaths(planPeriodSchema, { ...PERIOD, period: "week" })).toEqual(
      [""],
    );
  });

  it("describe a routine with its next occurrence, its period, its streak and its last occurrences", () => {
    const plan = {
      id: 1,
      category: "gym",
      name: "Home routine",
      link: { kind: "routine", id: 4 },
      linkName: "Home routine",
      rhythm: ON_TUESDAY_AND_FRIDAY,
      targetKm: null,
      status: "active",
      activeFrom: "2026-11-01",
      pausedOn: null,
      archivedOn: null,
      next: OCCURRENCE,
      period: null,
      streak: { current: 2, best: 5 },
      recent: [
        {
          dueOn: "2026-11-24",
          shownOn: "2026-11-24",
          state: "done",
          postponed: false,
        },
      ],
    };
    const stretching = {
      ...plan,
      id: 7,
      category: "other",
      name: "Stretching",
      link: null,
      linkName: null,
      rhythm: { ...ONCE_A_WEEK, amount: 3 },
      next: TIME_OF_THE_WEEK,
      period: PERIOD,
    };

    expect(planSchema.parse(plan)).toEqual(plan);
    expect(planSchema.parse(stretching)).toEqual(stretching);
    expect(issuePaths(planSchema, { ...plan, colour: "blue" })).toEqual([""]);
    expect(issuePaths(planSchema, without(plan, "period"))).toEqual(["period"]);
    expect(issuePaths(planSchema, { ...plan, current: null })).toEqual([""]);
  });

  it("describe the routines of a day with the periods that hold it", () => {
    const day = {
      date: "2026-12-01",
      today: "2026-12-01",
      hasPlans: true,
      items: [OCCURRENCE],
      periods: [PERIOD],
      next: null,
    };

    expect(planDayResponseSchema.parse(day)).toEqual(day);
    expect(issuePaths(planDayResponseSchema, without(day, "periods"))).toEqual([
      "periods",
    ]);
  });

  it("describe the statistics", () => {
    const statistics = {
      today: "2026-12-01",
      weeks: 12,
      from: "2026-09-14",
      to: "2026-12-01",
      overall: {
        counts: { done: 3, declined: 1, missed: 1, postponed: 1 },
        rates: { success: 0.6, declined: 0.2, missed: 0.2 },
        bestStreak: 2,
        bestWeekday: 2,
        weekdays: [{ weekday: 2, done: 3, settled: 5 }],
        weeks: [
          {
            weekStart: "2026-11-30",
            done: 1,
            declined: 0,
            missed: 0,
            postponed: 0,
          },
        ],
      },
      plans: [
        {
          id: 3,
          category: "reading",
          name: "Read",
          linkName: null,
          status: "archived",
          rhythm: {
            kind: "frequency",
            period: "week",
            everyWeeks: 1,
            unit: "pages",
            amount: 100,
          },
          counts: { done: 1, declined: 0, missed: 1, postponed: 0 },
          rates: { success: 0.5, declined: 0, missed: 0.5 },
          streak: { current: 0, best: 1 },
          periods: [
            {
              periodStart: "2026-11-30",
              periodEnd: "2026-12-06",
              amount: 30,
              target: 100,
              state: "planned",
            },
          ],
        },
      ],
    };
    expect(planStatisticsResponseSchema.parse(statistics)).toEqual(statistics);
    expect(
      issuePaths(planStatisticsResponseSchema, {
        ...statistics,
        overall: {
          ...statistics.overall,
          rates: { success: 1.2, declined: 0, missed: 0 },
        },
      }),
    ).toEqual(["overall.rates.success"]);
  });
});

describe("routines in the calendar", () => {
  const item = {
    key: "plan-1@2026-12-01",
    kind: "plan",
    calendarId: null,
    source: null,
    eventId: null,
    title: "Home routine",
    allDay: false,
    startDate: "2026-12-03",
    startTime: "19:00",
    endDate: "2026-12-03",
    endTime: "20:00",
    recurring: false,
    run: null,
    plan: OCCURRENCE,
  };

  it("are an occurrence kind that carries the occurrence of the routine, under no source", () => {
    expect(OCCURRENCE_KINDS).toContain("plan");
    expect(occurrenceSchema.parse(item)).toEqual(item);
  });

  it("are no longer an automatic source", () => {
    expect(AUTOMATIC_SOURCES).not.toContain("plans");
    expect(issuePaths(occurrenceSchema, { ...item, source: "plans" })).toEqual([
      "source",
    ]);
  });
});
