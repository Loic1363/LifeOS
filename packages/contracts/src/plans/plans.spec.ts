import { describe, expect, it } from "vitest";
import {
  AUTOMATIC_SOURCES,
  OCCURRENCE_KINDS,
  occurrenceSchema,
} from "../calendar/calendar.js";
import {
  PLAN_GOAL_UNITS_BY_CATEGORY,
  PLAN_LINK_KIND_BY_CATEGORY,
  newPlanInputSchema,
  planDayResponseSchema,
  planInputSchema,
  planOccurrenceActionInputSchema,
  planOccurrencePathSchema,
  planOccurrenceSchema,
  planRhythmSchema,
  planSchema,
  planStatisticsQuerySchema,
  planStatisticsResponseSchema,
  planStatusInputSchema,
} from "./plans.js";

const TIDY = {
  category: "home",
  name: "Tidy the room",
  rhythm: { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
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
  overdueSince: null,
  startTime: "19:00",
  endTime: "20:00",
  targetKm: null,
  goal: null,
  routineId: 4,
  actions: ["done", "decline", "postpone", "reset"],
  doneWithin: { from: "2026-12-01", to: "2026-12-02" },
  postponeWithin: { from: "2026-12-02", to: "2026-12-07" },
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

describe("planInputSchema", () => {
  it("takes a plan without a link, a distance or a start day unless told otherwise", () => {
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
});

describe("planRhythmSchema", () => {
  it("reads each of the four shapes", () => {
    expect(
      planRhythmSchema.parse({ kind: "weekdays", weekdays: [2, 4] }),
    ).toEqual({
      kind: "weekdays",
      weekdays: [2, 4],
      startTime: null,
      endTime: null,
    });
    for (const rhythm of [
      { kind: "interval", every: 2, unit: "weeks", toleranceDays: 3 },
      { kind: "monthly", dayOfMonth: 31, toleranceDays: 0 },
      { kind: "goal", period: "month", unit: "books", amount: 2 },
      { kind: "goal", period: "week", unit: "kilometres", amount: 20.5 },
    ]) {
      expect(planRhythmSchema.parse(rhythm)).toEqual(rhythm);
    }
  });

  it("refuses a weekday outside 1 to 7, a time that is not one, and fields of another shape", () => {
    expect(
      issuePaths(planRhythmSchema, { kind: "weekdays", weekdays: [8] }),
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
        kind: "monthly",
        dayOfMonth: 32,
        toleranceDays: 14,
      }),
    ).toEqual(["dayOfMonth", "toleranceDays"]);
    expect(
      issuePaths(planRhythmSchema, {
        kind: "goal",
        period: "week",
        unit: "pages",
        amount: 0,
      }),
    ).toEqual(["amount"]);
    expect(
      issuePaths(planRhythmSchema, {
        kind: "interval",
        every: 10,
        unit: "days",
        toleranceDays: 3,
        weekdays: [1],
      }),
    ).toEqual([""]);
    expect(issuePaths(planRhythmSchema, { kind: "yearly" })).toEqual(["kind"]);
  });
});

describe("the units and links of each category", () => {
  it("give goals to running, reading and series only", () => {
    expect(PLAN_GOAL_UNITS_BY_CATEGORY).toEqual({
      home: [],
      gym: [],
      running: ["runs", "kilometres"],
      reading: ["pages", "books"],
      series: ["episodes"],
    });
  });

  it("link a gym plan to a routine, a reading plan to a book and a series plan to a series", () => {
    expect(PLAN_LINK_KIND_BY_CATEGORY).toEqual({
      home: null,
      gym: "routine",
      running: null,
      reading: "book",
      series: "series",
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

  it("carry the day an occurrence was declined, or nothing", () => {
    const declined = {
      ...OCCURRENCE,
      state: "declined",
      plannedOn: "2026-12-11",
      shownOn: "2026-12-11",
      declinedOn: "2026-12-07",
    };
    const withoutTheDay = Object.fromEntries(
      Object.entries(OCCURRENCE).filter(([field]) => field !== "declinedOn"),
    );

    expect(planOccurrenceSchema.parse(declined)).toEqual(declined);
    expect(
      issuePaths(planOccurrenceSchema, { ...declined, declinedOn: "today" }),
    ).toEqual(["declinedOn"]);
    expect(issuePaths(planOccurrenceSchema, withoutTheDay)).toEqual([
      "declinedOn",
    ]);
  });

  it("describe a plan with its next occurrence, its streak and its last occurrences", () => {
    const plan = {
      id: 1,
      category: "gym",
      name: "Home routine",
      link: { kind: "routine", id: 4 },
      linkName: "Home routine",
      rhythm: {
        kind: "weekdays",
        weekdays: [2],
        startTime: "19:00",
        endTime: "20:00",
      },
      targetKm: null,
      status: "active",
      activeFrom: "2026-11-01",
      pausedOn: null,
      archivedOn: null,
      next: OCCURRENCE,
      current: null,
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

    expect(planSchema.parse(plan)).toEqual(plan);
    expect(issuePaths(planSchema, { ...plan, colour: "blue" })).toEqual([""]);
  });

  it("describe the plans of a day and the statistics", () => {
    const day = {
      date: "2026-12-01",
      today: "2026-12-01",
      hasPlans: true,
      items: [OCCURRENCE],
      next: null,
    };
    expect(planDayResponseSchema.parse(day)).toEqual(day);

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
          rhythm: { kind: "goal", period: "week", unit: "pages", amount: 100 },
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

describe("plans in the calendar", () => {
  it("are an automatic source and an occurrence kind that carries the occurrence of the plan", () => {
    expect(AUTOMATIC_SOURCES).toContain("plans");
    expect(OCCURRENCE_KINDS).toContain("plan");
    const item = {
      key: "plan-1@2026-12-01",
      kind: "plan",
      calendarId: null,
      source: "plans",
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

    expect(occurrenceSchema.parse(item)).toEqual(item);
  });
});
