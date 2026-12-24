import { describe, expect, it } from "vitest";
import {
  AUTOMATIC_SOURCES,
  CALENDAR_COLORS,
  OCCURRENCE_KINDS,
  SOURCE_COLORS,
  automaticSourceSchema,
  calendarColorSchema,
  calendarEventInputSchema,
  calendarEventSchema,
  calendarInputSchema,
  calendarSchema,
  calendarsResponseSchema,
  occurrenceSchema,
  occurrencesQuerySchema,
  occurrencesResponseSchema,
  recordIdPathSchema,
  recurrenceSchema,
} from "./calendar.js";

const TIMED_EVENT = {
  calendarId: 1,
  title: "Team meeting",
  allDay: false,
  startDate: "2026-11-16",
  startTime: "10:00",
  endDate: "2026-11-16",
  endTime: "11:00",
};

const HOLIDAY = {
  key: "holiday-2026-11-11-armistice-day",
  kind: "holiday",
  calendarId: null,
  source: "belgianHolidays",
  eventId: null,
  title: "Armistice Day",
  allDay: true,
  startDate: "2026-11-11",
  startTime: null,
  endDate: "2026-11-11",
  endTime: null,
  recurring: false,
  run: null,
  plan: null,
};

const TIME_OF_THE_WEEK = {
  planId: 7,
  category: "other",
  title: "Stretching",
  dueOn: "2026-11-10",
  plannedOn: "2026-11-15",
  shownOn: "2026-11-15",
  windowStart: "2026-11-09",
  windowEnd: "2026-11-15",
  state: "planned",
  doneOn: null,
  declinedOn: null,
  resolvedBy: null,
  postponedFrom: null,
  onAnyDay: true,
  startTime: null,
  endTime: null,
  targetKm: null,
  goal: null,
  routineId: null,
  actions: ["done", "decline"],
  doneWithin: { from: "2026-11-09", to: "2026-11-11" },
  postponeWithin: null,
};

const PERIOD = {
  planId: 7,
  category: "other",
  title: "Stretching",
  from: "2026-11-09",
  to: "2026-11-15",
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

describe("calendarInputSchema", () => {
  it("makes a calendar visible, with every source, unless told otherwise", () => {
    expect(
      calendarInputSchema.parse({ name: "Family", color: "heart" }),
    ).toEqual({
      name: "Family",
      color: "heart",
      visible: true,
      sources: {
        belgianHolidays: true,
        runs: true,
        outings: true,
        workouts: true,
      },
    });
    expect(
      calendarInputSchema.parse({
        name: "Family",
        color: "neutral",
        visible: false,
      }).visible,
    ).toBe(false);
  });

  it("refuses an empty or long name, an unknown colour and unknown fields", () => {
    expect(
      issuePaths(calendarInputSchema, { name: "", color: "body" }),
    ).toEqual(["name"]);
    expect(
      issuePaths(calendarInputSchema, { name: "x".repeat(41), color: "body" }),
    ).toEqual(["name"]);
    expect(
      issuePaths(calendarInputSchema, { name: "Family", color: "blue" }),
    ).toEqual(["color"]);
    expect(
      issuePaths(calendarInputSchema, {
        name: "Family",
        color: "body",
        position: 2,
      }),
    ).toEqual([""]);
  });

  it("takes one switch per automatic source and refuses a missing or unknown one", () => {
    const sources = {
      belgianHolidays: true,
      runs: false,
      outings: true,
      workouts: false,
    };

    expect(
      calendarInputSchema.parse({ name: "Work", color: "drinks", sources })
        .sources,
    ).toEqual(sources);
    expect(
      issuePaths(calendarInputSchema, {
        name: "Work",
        color: "drinks",
        sources: { belgianHolidays: true, runs: false },
      }),
    ).toEqual(["sources.outings", "sources.workouts"]);
    expect(
      issuePaths(calendarInputSchema, {
        name: "Work",
        color: "drinks",
        sources: { ...sources, gym: true },
      }),
    ).toEqual(["sources"]);
  });

  it("no longer takes a switch for the routines, which are on every calendar", () => {
    expect(AUTOMATIC_SOURCES).toEqual([
      "belgianHolidays",
      "runs",
      "outings",
      "workouts",
    ]);
    expect(
      issuePaths(calendarInputSchema, {
        name: "Work",
        color: "drinks",
        sources: {
          belgianHolidays: true,
          runs: true,
          outings: true,
          workouts: true,
          plans: true,
        },
      }),
    ).toEqual(["sources"]);
    expect(
      issuePaths(automaticSourceSchema, {
        key: "plans",
        name: "Plans",
        color: "neutral",
      }),
    ).toEqual(["key"]);
  });
});

describe("calendarsResponseSchema", () => {
  const calendar = {
    id: 1,
    name: "My calendar",
    color: "sleep",
    visible: true,
    isDefault: true,
    sources: {
      belgianHolidays: true,
      runs: true,
      outings: false,
      workouts: true,
    },
    eventCount: 3,
  };

  it("holds the calendars with their switches and event counts, and the automatic sources", () => {
    const response = {
      calendars: [calendar],
      sources: [
        { key: "belgianHolidays", name: "Belgian holidays", color: "neutral" },
        { key: "workouts", name: "Workouts", color: "gym" },
      ],
    };

    expect(calendarsResponseSchema.parse(response)).toEqual(response);
  });

  it("refuses a calendar that does not say whether it is the default one", () => {
    const { isDefault, ...withoutDefault } = calendar;

    expect(isDefault).toBe(true);
    expect(issuePaths(calendarSchema, withoutDefault)).toEqual(["isDefault"]);
  });

  it("refuses the list of built-in calendars of the earlier model", () => {
    expect(
      issuePaths(calendarsResponseSchema, {
        calendars: [calendar],
        sources: [],
        builtIn: [],
      }),
    ).toEqual([""]);
  });
});

describe("workouts in the calendar", () => {
  it("are an automatic source in the gym colour and an occurrence kind", () => {
    expect(AUTOMATIC_SOURCES).toContain("workouts");
    expect(OCCURRENCE_KINDS).toContain("workout");
    expect(SOURCE_COLORS).toContain("gym");
    expect(
      automaticSourceSchema.parse({
        key: "workouts",
        name: "Workouts",
        color: "gym",
      }).color,
    ).toBe("gym");
  });

  it("keep the gym colour out of the colours of a user calendar", () => {
    expect(CALENDAR_COLORS).not.toContain("gym");
    expect(calendarColorSchema.safeParse("gym").success).toBe(false);
  });
});

describe("path schema", () => {
  it("accepts only positive whole identifiers", () => {
    expect(recordIdPathSchema.safeParse({ id: "12" }).success).toBe(true);
    for (const id of ["0", "-1", "1.5", "abc", "", "1234567890"]) {
      expect(recordIdPathSchema.safeParse({ id }).success).toBe(false);
    }
  });
});

describe("recurrenceSchema", () => {
  it("repeats every one, without an end, unless told otherwise", () => {
    expect(recurrenceSchema.parse({ frequency: "yearly" })).toEqual({
      frequency: "yearly",
      interval: 1,
      until: null,
    });
  });

  it("refuses an unknown frequency and an interval outside 1 to 99", () => {
    expect(issuePaths(recurrenceSchema, { frequency: "hourly" })).toEqual([
      "frequency",
    ]);
    for (const interval of [0, 100, 1.5]) {
      expect(
        issuePaths(recurrenceSchema, { frequency: "weekly", interval }),
      ).toEqual(["interval"]);
    }
  });
});

describe("calendarEventInputSchema", () => {
  it("fills the optional fields of a timed event", () => {
    expect(calendarEventInputSchema.parse(TIMED_EVENT)).toEqual({
      ...TIMED_EVENT,
      notes: null,
      dayOff: false,
      recurrence: null,
    });
  });

  it("carries whether an event is a day off", () => {
    expect(
      calendarEventInputSchema.parse({
        ...TIMED_EVENT,
        allDay: true,
        dayOff: true,
        startTime: null,
        endTime: null,
      }).dayOff,
    ).toBe(true);
    expect(
      issuePaths(calendarEventInputSchema, { ...TIMED_EVENT, dayOff: "yes" }),
    ).toEqual(["dayOff"]);
  });

  it("accepts an all-day event without times", () => {
    expect(
      calendarEventInputSchema.parse({
        calendarId: 2,
        title: "Trip",
        allDay: true,
        startDate: "2026-11-20",
        endDate: "2026-11-22",
        recurrence: { frequency: "yearly" },
      }),
    ).toMatchObject({
      startTime: null,
      endTime: null,
      recurrence: { frequency: "yearly", interval: 1, until: null },
    });
  });

  it("refuses a missing title, a wrong time and a long note", () => {
    expect(
      issuePaths(calendarEventInputSchema, { ...TIMED_EVENT, title: "" }),
    ).toEqual(["title"]);
    expect(
      issuePaths(calendarEventInputSchema, {
        ...TIMED_EVENT,
        endTime: "24:00",
      }),
    ).toEqual(["endTime"]);
    expect(
      issuePaths(calendarEventInputSchema, {
        ...TIMED_EVENT,
        notes: "x".repeat(2001),
      }),
    ).toEqual(["notes"]);
  });

  it("gives a stored event its identifier", () => {
    expect(calendarEventSchema.parse({ id: 7, ...TIMED_EVENT }).id).toBe(7);
  });
});

describe("occurrences", () => {
  it("accepts a holiday of an automatic source", () => {
    expect(occurrenceSchema.parse(HOLIDAY)).toEqual(HOLIDAY);
  });

  it("refuses an unknown automatic source", () => {
    expect(issuePaths(occurrenceSchema, { ...HOLIDAY, source: "gym" })).toEqual(
      ["source"],
    );
  });

  it("accepts a run with its figures and an open end", () => {
    const run = {
      ...HOLIDAY,
      key: "run-1001",
      kind: "run",
      source: "runs",
      title: "Run",
      allDay: false,
      startTime: "07:10",
      run: { distanceM: 8200, durationSeconds: 2640, paceSecondsPerKm: 322 },
      plan: null,
    };

    expect(occurrenceSchema.parse(run)).toEqual(run);
  });

  it("asks for a range of two calendar dates", () => {
    expect(
      occurrencesQuerySchema.safeParse({ from: "2026-11-09", to: "2026-11-15" })
        .success,
    ).toBe(true);
    expect(issuePaths(occurrencesQuerySchema, { from: "2026-11-09" })).toEqual([
      "to",
    ]);
  });

  it("answers with the range, its occurrences and the periods of the routines", () => {
    const response = {
      from: "2026-11-09",
      to: "2026-11-15",
      occurrences: [HOLIDAY],
      periods: [PERIOD],
    };

    expect(occurrencesResponseSchema.parse(response)).toEqual(response);
    expect(
      occurrencesResponseSchema.parse({ ...response, periods: [] }).periods,
    ).toEqual([]);
  });

  it("refuses an answer without the periods, or with a period that is not one", () => {
    expect(
      issuePaths(occurrencesResponseSchema, {
        from: "2026-11-09",
        to: "2026-11-15",
        occurrences: [HOLIDAY],
      }),
    ).toEqual(["periods"]);
    expect(
      issuePaths(occurrencesResponseSchema, {
        from: "2026-11-09",
        to: "2026-11-15",
        occurrences: [],
        periods: [{ ...PERIOD, standing: "late" }],
      }),
    ).toEqual(["periods.0.standing"]);
  });

  it("carries a routine occurrence under no source", () => {
    const routine = {
      ...HOLIDAY,
      key: "plan-7@2026-11-10",
      kind: "plan",
      source: null,
      title: "Stretching",
      startDate: "2026-11-15",
      endDate: "2026-11-15",
      plan: TIME_OF_THE_WEEK,
    };

    expect(occurrenceSchema.parse(routine)).toEqual(routine);
    expect(
      issuePaths(occurrenceSchema, { ...routine, source: "plans" }),
    ).toEqual(["source"]);
  });
});
