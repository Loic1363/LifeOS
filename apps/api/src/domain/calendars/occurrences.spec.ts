import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { emptyDayLog } from "../day/day-log.js";
import { localDateTimeOf } from "../garmin/local-date-time.js";
import { testActivity } from "../../../test/garmin-records.js";
import { testWorkout } from "../../../test/gym-records.js";
import {
  AUTOMATIC_SOURCES,
  EVERY_SOURCE_INCLUDED,
  NO_SOURCE_INCLUDED,
  isAutomaticSourceKey,
  sourcesShownBy,
} from "./automatic-sources.js";
import { isCalendarColor } from "./calendar-color.js";
import { outingOccurrences } from "./outing-occurrences.js";
import { eventOccurrences } from "./event-occurrences.js";
import type { CalendarEvent } from "./event.js";
import {
  type Occurrence,
  compareOccurrences,
  lastOccupiedDate,
  occurrencesWithin,
} from "./occurrence.js";
import { runOccurrence } from "./run-occurrences.js";
import { WORKOUT_TITLE, workoutOccurrence } from "./workout-occurrences.js";
import {
  CALENDAR_NAME_MAX_LENGTH,
  DEFAULT_CALENDAR,
  canBeDeleted,
  createCalendarDetails,
} from "./user-calendar.js";

function day(text: string): CalendarDate {
  const parsed = parseCalendarDate(text);
  if (!parsed.ok) {
    throw new Error(`${text} is not a date`);
  }
  return parsed.value;
}

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: 7,
    calendarId: 1,
    title: "Team meeting",
    notes: null,
    allDay: false,
    dayOff: false,
    startDate: day("2026-11-16"),
    startMinute: 600,
    endDate: day("2026-11-16"),
    endMinute: 660,
    recurrence: null,
    ...overrides,
  };
}

function spans(occurrences: readonly Occurrence[]): readonly string[] {
  return occurrences.map(
    (occurrence) =>
      `${formatCalendarDate(occurrence.startDate)}→${formatCalendarDate(occurrence.endDate)}`,
  );
}

describe("eventOccurrences", () => {
  it("gives the one occurrence of an event that does not repeat", () => {
    expect(
      eventOccurrences(event(), day("2026-11-16"), day("2026-11-22")),
    ).toEqual([
      {
        key: "event-7@2026-11-16",
        kind: "event",
        calendarId: 1,
        source: null,
        eventId: 7,
        title: "Team meeting",
        allDay: false,
        startDate: day("2026-11-16"),
        startMinute: 600,
        endDate: day("2026-11-16"),
        endMinute: 660,
        recurring: false,
        run: null,
        plan: null,
      },
    ]);
    expect(
      eventOccurrences(event(), day("2026-11-17"), day("2026-11-22")),
    ).toEqual([]);
  });

  it("gives each occurrence of a series its own key and marks it as recurring", () => {
    const weekly = event({
      recurrence: { frequency: "weekly", interval: 1, until: null },
    });
    const occurrences = eventOccurrences(
      weekly,
      day("2026-11-16"),
      day("2026-11-30"),
    );

    expect(occurrences.map((occurrence) => occurrence.key)).toEqual([
      "event-7@2026-11-16",
      "event-7@2026-11-23",
      "event-7@2026-11-30",
    ]);
    expect(occurrences.every((occurrence) => occurrence.recurring)).toBe(true);
  });

  it("finds a trip of several days from any of its days", () => {
    const trip = event({
      allDay: true,
      startMinute: null,
      endMinute: null,
      startDate: day("2026-11-20"),
      endDate: day("2026-11-22"),
    });

    expect(
      spans(eventOccurrences(trip, day("2026-11-22"), day("2026-11-22"))),
    ).toEqual(["2026-11-20→2026-11-22"]);
  });

  it("keeps the length of every occurrence of a series", () => {
    const lateShift = event({
      startDate: day("2026-11-06"),
      startMinute: 1320,
      endDate: day("2026-11-07"),
      endMinute: 120,
      recurrence: { frequency: "weekly", interval: 1, until: null },
    });

    expect(
      spans(eventOccurrences(lateShift, day("2026-11-14"), day("2026-11-21"))),
    ).toEqual(["2026-11-13→2026-11-14", "2026-11-20→2026-11-21"]);
  });

  it("covers 400 days of a daily series", () => {
    const daily = event({
      startDate: day("2020-01-01"),
      endDate: day("2020-01-01"),
      recurrence: { frequency: "daily", interval: 1, until: null },
    });

    expect(
      eventOccurrences(daily, day("2026-01-01"), day("2027-02-04")),
    ).toHaveLength(400);
  });
});

describe("occurrencesWithin", () => {
  const meeting = eventOccurrences(
    event(),
    day("2026-11-16"),
    day("2026-11-16"),
  );
  const untilMidnight = eventOccurrences(
    event({
      id: 8,
      title: "Concert",
      startMinute: 1200,
      endDate: day("2026-11-17"),
      endMinute: 0,
    }),
    day("2026-11-16"),
    day("2026-11-17"),
  );

  it("leaves out an occurrence that ends at midnight from the next day", () => {
    const [concert] = untilMidnight;

    expect(concert && formatCalendarDate(lastOccupiedDate(concert))).toBe(
      "2026-11-16",
    );
    expect(
      occurrencesWithin(untilMidnight, day("2026-11-17"), day("2026-11-17")),
    ).toEqual([]);
    expect(
      occurrencesWithin(untilMidnight, day("2026-11-16"), day("2026-11-16")),
    ).toHaveLength(1);
  });

  it("sorts by day, all-day first, then by start time and title", () => {
    const [MEETING] = meeting;
    if (MEETING === undefined) {
      throw new Error("The meeting has an occurrence on its day");
    }
    const allDay: Occurrence = {
      ...MEETING,
      key: "holiday",
      title: "Zebra day",
      allDay: true,
      startMinute: null,
      endMinute: null,
    };
    const earlier: Occurrence = {
      ...MEETING,
      key: "earlier",
      title: "Breakfast",
      startMinute: 480,
    };
    const sameTime: Occurrence = {
      ...MEETING,
      key: "same",
      title: "Call",
    };
    const dayBefore: Occurrence = {
      ...MEETING,
      key: "before",
      startDate: day("2026-11-15"),
      endDate: day("2026-11-15"),
      startMinute: 1380,
      endMinute: 1400,
    };

    expect(
      occurrencesWithin(
        [...meeting, sameTime, earlier, allDay, dayBefore],
        day("2026-11-15"),
        day("2026-11-16"),
      ).map((occurrence) => occurrence.key),
    ).toEqual(["before", "holiday", "earlier", "same", "event-7@2026-11-16"]);
    expect(compareOccurrences(allDay, allDay)).toBe(0);
  });
});

describe("runOccurrence", () => {
  it("runs from the local start for the duration, with its figures", () => {
    expect(runOccurrence(testActivity(1001, day("2026-11-12")))).toEqual({
      key: "run-1001",
      kind: "run",
      calendarId: null,
      source: "runs",
      eventId: null,
      title: "Run",
      allDay: false,
      startDate: day("2026-11-12"),
      startMinute: 1110,
      endDate: day("2026-11-12"),
      endMinute: 1154,
      recurring: false,
      run: { distanceM: 8000, durationSeconds: 2640, paceSecondsPerKm: 330.03 },
      plan: null,
    });
  });

  it("ends on the next day when it crosses midnight", () => {
    const lateRun = runOccurrence(
      testActivity(1002, day("2026-11-12"), {
        startLocal: localDateTimeOf(day("2026-11-12"), 23, 50),
        durationSeconds: 1800,
      }),
    );

    expect(lateRun && formatCalendarDate(lateRun.endDate)).toBe("2026-11-13");
    expect(lateRun?.endMinute).toBe(20);
  });

  it("has an open end without a duration, and lasts at least a minute", () => {
    expect(
      runOccurrence(
        testActivity(1003, day("2026-11-12"), { durationSeconds: null }),
      ),
    ).toMatchObject({ endMinute: null, endDate: day("2026-11-12") });
    expect(
      runOccurrence(
        testActivity(1004, day("2026-11-12"), { durationSeconds: 5 }),
      )?.endMinute,
    ).toBe(1111);
  });

  it("ignores activities that are not runs", () => {
    expect(
      runOccurrence(
        testActivity(1005, day("2026-11-12"), { typeKey: "cycling" }),
      ),
    ).toBeNull();
    expect(
      runOccurrence(
        testActivity(1006, day("2026-11-12"), { typeKey: "trail_running" }),
      ),
    ).not.toBeNull();
  });
});

describe("outingOccurrences", () => {
  const friday = day("2026-11-13");

  function outing(
    description: string,
    startMinute: number | null,
    endMinute: number | null,
  ) {
    return { description, startMinute, endMinute, people: ["Anne"] };
  }

  function outingOf(startMinute: number | null, endMinute: number | null) {
    return outingOccurrences({
      ...emptyDayLog(friday),
      outings: [outing("Dinner with Anne", startMinute, endMinute)],
    })[0];
  }

  it("runs from its start to its end, titled with its description", () => {
    expect(outingOf(1170, 1425)).toEqual({
      key: "outing-2026-11-13-0",
      kind: "outing",
      calendarId: null,
      source: "outings",
      eventId: null,
      title: "Dinner with Anne",
      allDay: false,
      startDate: friday,
      startMinute: 1170,
      endDate: friday,
      endMinute: 1425,
      recurring: false,
      run: null,
      plan: null,
    });
  });

  it("shows a daytime outing on its real time range", () => {
    expect(outingOf(780, 960)).toMatchObject({
      allDay: false,
      startDate: friday,
      startMinute: 780,
      endDate: friday,
      endMinute: 960,
    });
  });

  it("starts on its log day and ends on the next day when it ends after midnight", () => {
    expect(outingOf(1170, 1500)).toMatchObject({
      startDate: friday,
      endDate: day("2026-11-14"),
      endMinute: 60,
    });
    expect(outingOf(1170, 1440)).toMatchObject({
      startDate: friday,
      endDate: day("2026-11-14"),
      endMinute: 0,
    });
  });

  it("falls on the next calendar date when it starts before five on its log day", () => {
    const saturday = day("2026-11-14");

    expect(outingOf(60, 210)).toMatchObject({
      allDay: false,
      startDate: saturday,
      startMinute: 60,
      endDate: saturday,
      endMinute: 210,
    });
    expect(outingOf(4 * 60 + 59, null)).toMatchObject({
      startDate: saturday,
      startMinute: 4 * 60 + 59,
      endDate: saturday,
      endMinute: null,
    });
    expect(outingOf(0, 30)).toMatchObject({
      startDate: saturday,
      startMinute: 0,
      endDate: saturday,
      endMinute: 30,
    });
  });

  it("stays on its log day from five onwards", () => {
    expect(outingOf(5 * 60, 6 * 60)).toMatchObject({
      startDate: friday,
      startMinute: 300,
      endDate: friday,
      endMinute: 360,
    });
  });

  it("ends two dates after its log day when it starts before five and ends past the next midnight", () => {
    expect(outingOf(4 * 60, 24 * 60 + 30)).toMatchObject({
      startDate: day("2026-11-14"),
      startMinute: 240,
      endDate: day("2026-11-15"),
      endMinute: 30,
    });
  });

  it("is an all-day item of its day without times, and open-ended without an end", () => {
    expect(outingOf(null, null)).toMatchObject({
      allDay: true,
      startDate: friday,
      startMinute: null,
      endMinute: null,
      endDate: friday,
    });
    expect(outingOf(1170, null)).toMatchObject({
      allDay: false,
      startMinute: 1170,
      endMinute: null,
      endDate: friday,
    });
  });

  it("gives one item per outing of the day, each with its own key", () => {
    const occurrences = outingOccurrences({
      ...emptyDayLog(friday),
      outings: [
        outing("Shopping at Rive Gauche", 780, 960),
        outing("Bar", 1320, 1530),
        outing("Coffee", null, null),
      ],
    });

    expect(
      occurrences.map(({ key, title, allDay }) => [key, title, allDay]),
    ).toEqual([
      ["outing-2026-11-13-0", "Shopping at Rive Gauche", false],
      ["outing-2026-11-13-1", "Bar", false],
      ["outing-2026-11-13-2", "Coffee", true],
    ]);
  });

  it("is nothing for a day without an outing", () => {
    expect(outingOccurrences(emptyDayLog(friday))).toEqual([]);
  });
});

describe("workoutOccurrence", () => {
  const sunday = day("2026-11-15");

  it("is an all-day item named after its routine when it has no start time", () => {
    const workout = testWorkout(sunday);

    expect(workoutOccurrence(workout, "Home routine")).toEqual({
      key: `workout-${String(workout.id)}`,
      kind: "workout",
      calendarId: null,
      source: "workouts",
      eventId: null,
      title: "Home routine",
      allDay: true,
      startDate: sunday,
      startMinute: null,
      endDate: sunday,
      endMinute: null,
      recurring: false,
      run: null,
      plan: null,
    });
  });

  it('is named "Workout" without a routine', () => {
    expect(workoutOccurrence(testWorkout(sunday), null).title).toBe(
      WORKOUT_TITLE,
    );
    expect(WORKOUT_TITLE).toBe("Workout");
  });

  it("starts at its start time and stays open-ended without a duration", () => {
    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, { startMinute: 18 * 60 + 30 }),
        null,
      ),
    ).toMatchObject({
      allDay: false,
      startMinute: 1110,
      endDate: sunday,
      endMinute: null,
    });
  });

  it("ends after its duration, rounded to the minute", () => {
    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, {
          startMinute: 18 * 60 + 30,
          durationSeconds: 21 * 60 + 40,
        }),
        null,
      ),
    ).toMatchObject({ startMinute: 1110, endDate: sunday, endMinute: 1132 });
  });

  it("ends on the next day when it runs past midnight", () => {
    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, {
          startMinute: 23 * 60 + 50,
          durationSeconds: 30 * 60,
        }),
        null,
      ),
    ).toMatchObject({ endDate: day("2026-11-16"), endMinute: 20 });
  });

  it("falls on the next calendar date when it starts before five on its log day", () => {
    const monday = day("2026-11-16");

    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, {
          startMinute: 60,
          durationSeconds: 20 * 60,
        }),
        null,
      ),
    ).toMatchObject({
      allDay: false,
      startDate: monday,
      startMinute: 60,
      endDate: monday,
      endMinute: 80,
    });
    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, { startMinute: 4 * 60 + 59 }),
        null,
      ),
    ).toMatchObject({ startDate: monday, endDate: monday, endMinute: null });
  });

  it("stays on its log day from five onwards", () => {
    expect(
      workoutOccurrence(
        testWorkout(sunday, undefined, { startMinute: 5 * 60 }),
        null,
      ),
    ).toMatchObject({ startDate: sunday, startMinute: 300 });
  });
});

describe("automatic sources", () => {
  it("lists the four sources with their fixed names and colours", () => {
    expect(AUTOMATIC_SOURCES).toEqual([
      { key: "belgianHolidays", name: "Belgian holidays", color: "neutral" },
      { key: "runs", name: "Runs", color: "activity" },
      { key: "outings", name: "Outings", color: "social" },
      { key: "workouts", name: "Workouts", color: "gym" },
    ]);
  });

  it("holds no source for the routines, which no calendar switches off", () => {
    const keys = AUTOMATIC_SOURCES.map((source) => source.key);

    expect(isAutomaticSourceKey("plans")).toBe(false);
    expect(Object.keys(EVERY_SOURCE_INCLUDED)).toEqual(keys);
    expect(Object.keys(NO_SOURCE_INCLUDED)).toEqual(keys);
    expect(Object.keys(sourcesShownBy([]))).toEqual(keys);
  });

  it("recognises its keys and the calendar colours", () => {
    expect(isAutomaticSourceKey("runs")).toBe(true);
    expect(isAutomaticSourceKey("work")).toBe(false);
    expect(isCalendarColor("neutral")).toBe(true);
    expect(isCalendarColor("blue")).toBe(false);
  });
});

describe("sourcesShownBy", () => {
  it("shows a source once when several visible calendars include it", () => {
    expect(
      sourcesShownBy([
        { visible: true, sources: EVERY_SOURCE_INCLUDED },
        { visible: true, sources: EVERY_SOURCE_INCLUDED },
      ]),
    ).toEqual(EVERY_SOURCE_INCLUDED);
  });

  it("shows a source as soon as one visible calendar includes it", () => {
    expect(
      sourcesShownBy([
        { visible: true, sources: { ...NO_SOURCE_INCLUDED, runs: true } },
        {
          visible: true,
          sources: { ...NO_SOURCE_INCLUDED, belgianHolidays: true },
        },
      ]),
    ).toEqual({
      belgianHolidays: true,
      runs: true,
      outings: false,
      workouts: false,
    });
  });

  it("leaves out a source that every visible calendar has switched off", () => {
    expect(
      sourcesShownBy([
        { visible: true, sources: { ...EVERY_SOURCE_INCLUDED, runs: false } },
        { visible: true, sources: { ...EVERY_SOURCE_INCLUDED, runs: false } },
      ]),
    ).toEqual({
      belgianHolidays: true,
      runs: false,
      outings: true,
      workouts: true,
    });
  });

  it("ignores the switches of a hidden calendar", () => {
    expect(
      sourcesShownBy([
        { visible: false, sources: EVERY_SOURCE_INCLUDED },
        {
          visible: true,
          sources: { ...NO_SOURCE_INCLUDED, outings: true },
        },
      ]),
    ).toEqual({
      belgianHolidays: false,
      runs: false,
      outings: true,
      workouts: false,
    });
  });

  it("shows nothing without a visible calendar", () => {
    expect(sourcesShownBy([])).toEqual(NO_SOURCE_INCLUDED);
    expect(
      sourcesShownBy([{ visible: false, sources: EVERY_SOURCE_INCLUDED }]),
    ).toEqual(NO_SOURCE_INCLUDED);
  });
});

describe("createCalendarDetails", () => {
  it("trims the name and keeps the colour, the visibility and the switches", () => {
    const sources = {
      belgianHolidays: true,
      runs: false,
      outings: true,
      workouts: false,
    };

    expect(
      createCalendarDetails({
        name: "  Family ",
        color: "heart",
        visible: false,
        sources,
      }),
    ).toEqual({
      ok: true,
      value: { name: "Family", color: "heart", visible: false, sources },
    });
  });

  it("refuses a blank or long name and an unknown colour", () => {
    const result = createCalendarDetails({
      name: "   ",
      color: "blue",
      visible: true,
      sources: EVERY_SOURCE_INCLUDED,
    });

    expect(result.ok ? [] : result.issues).toEqual([
      { path: ["name"], message: "must be between 1 and 40 characters" },
      { path: ["color"], message: "must be one of the calendar colors" },
    ]);
    expect(
      createCalendarDetails({
        name: "x".repeat(CALENDAR_NAME_MAX_LENGTH + 1),
        color: "body",
        visible: true,
        sources: EVERY_SOURCE_INCLUDED,
      }).ok,
    ).toBe(false);
  });
});

describe("the default calendar", () => {
  it('is a violet "My calendar", visible, with every source', () => {
    expect(DEFAULT_CALENDAR).toEqual({
      name: "My calendar",
      color: "sleep",
      visible: true,
      sources: {
        belgianHolidays: true,
        runs: true,
        outings: true,
        workouts: true,
      },
    });
  });

  it("can never be deleted, whatever its name, while the others can", () => {
    const renamed = { ...DEFAULT_CALENDAR, name: "Home", id: 1 };

    expect(canBeDeleted({ ...renamed, isDefault: true })).toBe(false);
    expect(canBeDeleted({ ...renamed, id: 2, isDefault: false })).toBe(true);
  });
});
