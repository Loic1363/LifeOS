import {
  apiErrorResponseSchema,
  calendarEventSchema,
  calendarSchema,
  calendarsResponseSchema,
  dayMarksResponseSchema,
  occurrencesResponseSchema,
  planSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity } from "../../../test/garmin-records.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { EVERY_SOURCE_INCLUDED } from "../../domain/calendars/automatic-sources.js";
import type { CalendarDetails } from "../../domain/calendars/user-calendar.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import { DEFAULT_CALENDAR_KEPT_MESSAGE } from "./calendar.controller.js";

const NOW = new Date("2026-11-14T10:00:00Z");
const PERSONAL_ID = 1;
const WORK_ID = 2;

const MEETING = {
  calendarId: WORK_ID,
  title: "Team meeting",
  allDay: false,
  startDate: "2026-11-16",
  startTime: "10:00",
  endDate: "2026-11-16",
  endTime: "11:00",
};

const EVERY_SOURCE = {
  belgianHolidays: true,
  runs: true,
  outings: true,
  workouts: true,
};
const NO_SOURCE = {
  belgianHolidays: false,
  runs: false,
  outings: false,
  workouts: false,
};

const SOURCES = [
  { key: "belgianHolidays", name: "Belgian holidays", color: "neutral" },
  { key: "runs", name: "Runs", color: "activity" },
  { key: "outings", name: "Outings", color: "social" },
  { key: "workouts", name: "Workouts", color: "gym" },
];

const PLANTS_ON_MONDAY_AND_THURSDAY = {
  category: "home",
  name: "Water the plants",
  rhythm: { kind: "weekdays", weekdays: [1, 4] },
};

const STRETCHING_THREE_TIMES_A_WEEK = {
  category: "other",
  name: "Stretching",
  rhythm: { kind: "frequency", period: "week", unit: "times", amount: 3 },
};

const THREE_WEEKS = { from: "2026-11-16", to: "2026-12-06" };

const WORK: CalendarDetails = {
  name: "Work",
  color: "drinks",
  visible: true,
  sources: EVERY_SOURCE_INCLUDED,
};

let calendarEvents: FakeCalendarEventRepository;
let calendars: FakeCalendarRepository;
let dayLogs: FakeDayLogRepository;
let garminRecords: FakeGarminRecordRepository;
let gym: FakeGymRepository;
let api: TestApi;

beforeEach(async () => {
  calendarEvents = new FakeCalendarEventRepository();
  calendars = new FakeCalendarRepository(calendarEvents, [WORK]);
  dayLogs = new FakeDayLogRepository([
    {
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 13)),
      outings: [
        {
          description: "Dinner with Anne",
          startMinute: 1170,
          endMinute: 1500,
          people: ["Anne"],
        },
      ],
    },
  ]);
  garminRecords = new FakeGarminRecordRepository({
    activities: [
      testActivity(1001, unsafeCalendarDate(2026, 11, 12)),
      testActivity(1002, unsafeCalendarDate(2026, 11, 12), {
        typeKey: "cycling",
      }),
    ],
  });
  gym = new FakeGymRepository();
  api = await startTestApi({
    dayLogs,
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOW),
    garminRecords,
    calendars,
    calendarEvents,
    gym,
  });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

function pathsOf(response: request.Response): readonly string[] {
  return issuesOf(response).map((issue) => issue.path);
}

async function listed(from: string, to: string) {
  const response = await request(api.server)
    .get(`/api/calendar/occurrences?from=${from}&to=${to}`)
    .expect(200);
  return parseBody(response, occurrencesResponseSchema);
}

async function occurrences(from: string, to: string) {
  return (await listed(from, to)).occurrences;
}

async function addPlan(plan: Record<string, unknown>) {
  const response = await request(api.server)
    .post("/api/plans")
    .send(plan)
    .expect(201);
  return parseBody(response, planSchema);
}

async function routinesOfThreeWeeks() {
  const { occurrences: all, periods } = await listed(
    THREE_WEEKS.from,
    THREE_WEEKS.to,
  );
  return {
    kinds: [...new Set(all.map((occurrence) => occurrence.kind))].sort(),
    occurrences: all
      .filter((occurrence) => occurrence.kind === "plan")
      .map((occurrence) => [
        occurrence.title,
        occurrence.startDate,
        occurrence.source,
        occurrence.calendarId,
        occurrence.plan?.state,
      ]),
    periods: periods.map((period) => [
      period.title,
      period.from,
      period.to,
      period.target,
      period.standing,
    ]),
  };
}

const ROUTINES_OF_THREE_WEEKS = {
  occurrences: [
    ["Water the plants", "2026-11-16", null, null, "planned"],
    ["Water the plants", "2026-11-19", null, null, "planned"],
    ["Water the plants", "2026-11-23", null, null, "planned"],
    ["Water the plants", "2026-11-26", null, null, "planned"],
    ["Water the plants", "2026-11-30", null, null, "planned"],
    ["Water the plants", "2026-12-03", null, null, "planned"],
  ],
  periods: [
    ["Stretching", "2026-11-16", "2026-11-22", 3, "open"],
    ["Stretching", "2026-11-23", "2026-11-29", 3, "open"],
    ["Stretching", "2026-11-30", "2026-12-06", 3, "open"],
  ],
};

async function titles(from: string, to: string): Promise<readonly string[]> {
  return (await occurrences(from, to)).map((occurrence) => occurrence.title);
}

async function putCalendar(id: number, calendar: Record<string, unknown>) {
  const response = await request(api.server)
    .put(`/api/calendar/calendars/${String(id)}`)
    .send(calendar)
    .expect(200);
  return parseBody(response, calendarSchema);
}

async function addEvent(event: Record<string, unknown>) {
  const response = await request(api.server)
    .post("/api/calendar/events")
    .send(event)
    .expect(201);
  return parseBody(response, calendarEventSchema);
}

describe("GET /api/calendar/calendars", () => {
  it("lists the calendars, the default one first, then the automatic sources", async () => {
    await addEvent(MEETING);

    const response = await request(api.server)
      .get("/api/calendar/calendars")
      .expect(200);

    expect(parseBody(response, calendarsResponseSchema)).toEqual({
      calendars: [
        {
          id: PERSONAL_ID,
          name: "My calendar",
          color: "sleep",
          visible: true,
          isDefault: true,
          sources: EVERY_SOURCE,
          eventCount: 0,
        },
        {
          id: WORK_ID,
          name: "Work",
          color: "drinks",
          visible: true,
          isDefault: false,
          sources: EVERY_SOURCE,
          eventCount: 1,
        },
      ],
      sources: SOURCES,
    });
  });
});

describe("POST /api/calendar/calendars", () => {
  it("adds a visible calendar at the end, with every source, that is not the default", async () => {
    const response = await request(api.server)
      .post("/api/calendar/calendars")
      .send({ name: "  Family ", color: "heart" })
      .expect(201);

    expect(parseBody(response, calendarSchema)).toEqual({
      id: 3,
      name: "Family",
      color: "heart",
      visible: true,
      isDefault: false,
      sources: EVERY_SOURCE,
      eventCount: 0,
    });
  });

  it("adds a calendar with some sources switched off", async () => {
    const sources = {
      belgianHolidays: true,
      runs: false,
      outings: false,
      workouts: true,
    };

    const response = await request(api.server)
      .post("/api/calendar/calendars")
      .send({ name: "Family", color: "heart", sources })
      .expect(201);

    expect(parseBody(response, calendarSchema).sources).toEqual(sources);
  });

  it("refuses a blank name and an unknown colour on their fields", async () => {
    const blank = await request(api.server)
      .post("/api/calendar/calendars")
      .send({ name: "   ", color: "heart" })
      .expect(400);
    const unknownColor = await request(api.server)
      .post("/api/calendar/calendars")
      .send({ name: "Family", color: "blue" })
      .expect(400);

    expect(issuesOf(blank)).toEqual([
      { path: "name", message: "must be between 1 and 40 characters" },
    ]);
    expect(pathsOf(unknownColor)).toEqual(["color"]);
  });

  it("refuses a missing switch, an unknown source, the former switch of the plans and a request to be the default", async () => {
    const missing = await request(api.server)
      .post("/api/calendar/calendars")
      .send({
        name: "Family",
        color: "heart",
        sources: { belgianHolidays: true, runs: true },
      })
      .expect(400);
    const unknown = await request(api.server)
      .post("/api/calendar/calendars")
      .send({
        name: "Family",
        color: "heart",
        sources: { ...EVERY_SOURCE, gym: true },
      })
      .expect(400);
    const formerPlans = await request(api.server)
      .post("/api/calendar/calendars")
      .send({
        name: "Family",
        color: "heart",
        sources: { ...EVERY_SOURCE, plans: true },
      })
      .expect(400);
    const asDefault = await request(api.server)
      .post("/api/calendar/calendars")
      .send({ name: "Family", color: "heart", isDefault: true })
      .expect(400);

    expect(pathsOf(missing)).toEqual(["sources.outings", "sources.workouts"]);
    expect(pathsOf(unknown)).toEqual(["sources"]);
    expect(pathsOf(formerPlans)).toEqual(["sources"]);
    expect(pathsOf(asDefault)).toEqual([""]);
  });
});

describe("PUT /api/calendar/calendars/:id", () => {
  it("renames, recolours and hides a calendar, keeping its event count", async () => {
    await addEvent(MEETING);

    expect(
      await putCalendar(WORK_ID, {
        name: "Office",
        color: "body",
        visible: false,
      }),
    ).toEqual({
      id: WORK_ID,
      name: "Office",
      color: "body",
      visible: false,
      isDefault: false,
      sources: EVERY_SOURCE,
      eventCount: 1,
    });
  });

  it("switches each source of a calendar off and on again", async () => {
    const off = await putCalendar(WORK_ID, {
      name: "Work",
      color: "drinks",
      sources: NO_SOURCE,
    });
    const on = await putCalendar(WORK_ID, {
      name: "Work",
      color: "drinks",
      sources: { ...NO_SOURCE, runs: true },
    });

    expect(off.sources).toEqual(NO_SOURCE);
    expect(on.sources).toEqual({ ...NO_SOURCE, runs: true });
  });

  it("renames and recolours the default calendar, which stays the default", async () => {
    expect(
      await putCalendar(PERSONAL_ID, { name: "Home", color: "heart" }),
    ).toMatchObject({
      id: PERSONAL_ID,
      name: "Home",
      color: "heart",
      isDefault: true,
    });
  });

  it("answers 404 for a calendar that does not exist", async () => {
    const response = await request(api.server)
      .put("/api/calendar/calendars/99")
      .send({ name: "Work", color: "body" })
      .expect(404);

    expect(parseBody(response, apiErrorResponseSchema).error.code).toBe(
      "not_found",
    );
  });

  it("refuses an identifier that is not a positive whole number", async () => {
    const response = await request(api.server)
      .put("/api/calendar/calendars/abc")
      .send({ name: "Work", color: "body" })
      .expect(400);

    expect(pathsOf(response)).toEqual(["id"]);
  });
});

describe("DELETE /api/calendar/calendars/:id", () => {
  it("removes the calendar and its events, and leaves the other events alone", async () => {
    const meeting = await addEvent(MEETING);
    const dentist = await addEvent({
      ...MEETING,
      calendarId: PERSONAL_ID,
      title: "Dentist",
    });

    await request(api.server)
      .delete(`/api/calendar/calendars/${String(WORK_ID)}`)
      .expect(204);

    await request(api.server)
      .get(`/api/calendar/events/${String(meeting.id)}`)
      .expect(404);
    await request(api.server)
      .get(`/api/calendar/events/${String(dentist.id)}`)
      .expect(200);
    expect(await titles("2026-11-16", "2026-11-16")).toEqual(["Dentist"]);
  });

  it("refuses to delete the default calendar with 409, and keeps it and its events", async () => {
    await addEvent({ ...MEETING, calendarId: PERSONAL_ID });

    const response = await request(api.server)
      .delete(`/api/calendar/calendars/${String(PERSONAL_ID)}`)
      .expect(409);

    expect(parseBody(response, apiErrorResponseSchema)).toEqual({
      error: {
        code: "conflict",
        message: DEFAULT_CALENDAR_KEPT_MESSAGE,
        issues: [],
      },
    });
    expect(await titles("2026-11-16", "2026-11-16")).toEqual(["Team meeting"]);
  });

  it("still refuses once the default calendar is renamed", async () => {
    await putCalendar(PERSONAL_ID, { name: "Home", color: "heart" });

    await request(api.server)
      .delete(`/api/calendar/calendars/${String(PERSONAL_ID)}`)
      .expect(409);
  });

  it("answers 404 for a calendar that does not exist", async () => {
    await request(api.server).delete("/api/calendar/calendars/99").expect(404);
  });
});

describe("the removed route of the built-in calendars", () => {
  it("answers 404", async () => {
    await request(api.server)
      .put("/api/calendar/built-in/runs")
      .send({ visible: false })
      .expect(404);
  });
});

describe("the events of /api/calendar/events", () => {
  it("stores a timed event and answers with it", async () => {
    const added = await addEvent({ ...MEETING, notes: " Room 2 " });

    expect(added).toEqual({
      id: 1,
      ...MEETING,
      notes: "Room 2",
      dayOff: false,
      recurrence: null,
    });

    const read = await request(api.server)
      .get("/api/calendar/events/1")
      .expect(200);

    expect(parseBody(read, calendarEventSchema)).toEqual(added);
  });

  it("stores a yearly all-day event", async () => {
    const birthday = await addEvent({
      calendarId: PERSONAL_ID,
      title: "Anne's birthday",
      allDay: true,
      startDate: "2024-02-29",
      endDate: "2024-02-29",
      recurrence: { frequency: "yearly" },
    });

    expect(birthday).toMatchObject({
      startTime: null,
      endTime: null,
      recurrence: { frequency: "yearly", interval: 1, until: null },
    });
    expect(await titles("2027-02-28", "2027-02-28")).toEqual([
      "Anne's birthday",
    ]);
  });

  it("stores an all-day event as a day off, and refuses a timed day off", async () => {
    const leave = await addEvent({
      calendarId: PERSONAL_ID,
      title: "Leave",
      allDay: true,
      dayOff: true,
      startDate: "2026-11-23",
      endDate: "2026-11-24",
    });

    expect(leave).toMatchObject({ allDay: true, dayOff: true });

    const timed = await request(api.server)
      .post("/api/calendar/events")
      .send({ ...MEETING, dayOff: true })
      .expect(400);

    expect(issuesOf(timed)).toEqual([
      { path: "dayOff", message: "a day off is an all-day event" },
    ]);
  });

  it("replaces the whole series", async () => {
    const weekly = await addEvent({
      ...MEETING,
      recurrence: { frequency: "weekly" },
    });

    const response = await request(api.server)
      .put(`/api/calendar/events/${String(weekly.id)}`)
      .send({
        ...MEETING,
        calendarId: PERSONAL_ID,
        title: "Stand-up",
        startTime: "09:00",
        endTime: "09:15",
        recurrence: { frequency: "daily", until: "2026-11-18" },
      })
      .expect(200);

    expect(parseBody(response, calendarEventSchema)).toMatchObject({
      id: weekly.id,
      calendarId: PERSONAL_ID,
      title: "Stand-up",
      recurrence: { frequency: "daily", interval: 1, until: "2026-11-18" },
    });
    expect(await titles("2026-11-16", "2026-11-23")).toEqual([
      "Stand-up",
      "Stand-up",
      "Stand-up",
    ]);
  });

  it("removes the whole series", async () => {
    const weekly = await addEvent({
      ...MEETING,
      recurrence: { frequency: "weekly" },
    });

    await request(api.server)
      .delete(`/api/calendar/events/${String(weekly.id)}`)
      .expect(204);

    expect(await titles("2026-11-16", "2026-12-31")).toEqual(["Christmas Day"]);
  });

  it("answers 404 for an event that does not exist", async () => {
    await request(api.server).get("/api/calendar/events/99").expect(404);
    await request(api.server)
      .put("/api/calendar/events/99")
      .send(MEETING)
      .expect(404);
    await request(api.server).delete("/api/calendar/events/99").expect(404);
  });

  it("refuses an event of a calendar that does not exist", async () => {
    const response = await request(api.server)
      .post("/api/calendar/events")
      .send({ ...MEETING, calendarId: 99 })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      {
        path: "calendarId",
        message: "must be the identifier of an existing calendar",
      },
    ]);
  });

  it("reports each wrong field of an event", async () => {
    const response = await request(api.server)
      .post("/api/calendar/events")
      .send({
        ...MEETING,
        title: "   ",
        endTime: "09:00",
        recurrence: { frequency: "weekly", until: "2026-11-01" },
      })
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "title", message: "must be between 1 and 120 characters" },
      {
        path: "recurrence.until",
        message: "must not be before the start date",
      },
      { path: "endTime", message: "must be after the start" },
    ]);
  });

  it("refuses times on an all-day event and a span over 31 days", async () => {
    const withTimes = await request(api.server)
      .post("/api/calendar/events")
      .send({ ...MEETING, allDay: true })
      .expect(400);
    const tooLong = await request(api.server)
      .post("/api/calendar/events")
      .send({ ...MEETING, endDate: "2026-12-18" })
      .expect(400);

    expect(pathsOf(withTimes)).toEqual(["startTime", "endTime"]);
    expect(pathsOf(tooLong)).toEqual(["endDate"]);
  });
});

describe("GET /api/calendar/occurrences", () => {
  it("gathers events, holidays, runs and outings in order", async () => {
    await addEvent({
      ...MEETING,
      startDate: "2026-11-12",
      endDate: "2026-11-12",
    });
    await addEvent({
      calendarId: PERSONAL_ID,
      title: "Trip",
      allDay: true,
      startDate: "2026-11-13",
      endDate: "2026-11-15",
    });

    const listed = await occurrences("2026-11-09", "2026-11-15");

    expect(
      listed.map((occurrence) => [
        occurrence.kind,
        occurrence.title,
        occurrence.startDate,
        occurrence.startTime,
        occurrence.endDate,
        occurrence.endTime,
      ]),
    ).toEqual([
      ["holiday", "Armistice Day", "2026-11-11", null, "2026-11-11", null],
      ["event", "Team meeting", "2026-11-12", "10:00", "2026-11-12", "11:00"],
      ["run", "Run", "2026-11-12", "18:30", "2026-11-12", "19:14"],
      ["event", "Trip", "2026-11-13", null, "2026-11-15", null],
      [
        "outing",
        "Dinner with Anne",
        "2026-11-13",
        "19:30",
        "2026-11-14",
        "01:00",
      ],
    ]);
  });

  it("names the calendar of each occurrence and the figures of a run", async () => {
    await addEvent({
      ...MEETING,
      startDate: "2026-11-12",
      endDate: "2026-11-12",
    });

    const listed = await occurrences("2026-11-11", "2026-11-13");

    expect(
      listed.map((occurrence) => [
        occurrence.key,
        occurrence.calendarId,
        occurrence.source,
        occurrence.eventId,
      ]),
    ).toEqual([
      ["holiday-armistice-day@2026-11-11", null, "belgianHolidays", null],
      ["event-1@2026-11-12", WORK_ID, null, 1],
      ["run-1001", null, "runs", null],
      ["outing-2026-11-13-0", null, "outings", null],
    ]);
    expect(listed.find((occurrence) => occurrence.kind === "run")?.run).toEqual(
      {
        distanceM: 8000,
        durationSeconds: 2640,
        paceSecondsPerKm: 330.03,
      },
    );
  });

  it("includes an outing that began the day before the range", async () => {
    expect(await titles("2026-11-14", "2026-11-14")).toEqual([
      "Dinner with Anne",
    ]);
  });

  it("shows each outing of a day on its time range, and one without times as an all-day item", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 14)),
      outings: [
        {
          description: "Shopping at Rive Gauche",
          startMinute: 780,
          endMinute: 960,
          people: ["Romain"],
        },
        {
          description: "Coffee with Clara",
          startMinute: null,
          endMinute: null,
          people: [],
        },
        {
          description: "Bar",
          startMinute: 1320,
          endMinute: 1530,
          people: [],
        },
      ],
    });

    const listed = await occurrences("2026-11-14", "2026-11-14");

    expect(
      listed
        .filter((occurrence) => occurrence.startDate === "2026-11-14")
        .map((occurrence) => [
          occurrence.key,
          occurrence.kind,
          occurrence.source,
          occurrence.title,
          occurrence.allDay,
          occurrence.startTime,
          occurrence.endDate,
          occurrence.endTime,
        ]),
    ).toEqual([
      [
        "outing-2026-11-14-1",
        "outing",
        "outings",
        "Coffee with Clara",
        true,
        null,
        "2026-11-14",
        null,
      ],
      [
        "outing-2026-11-14-0",
        "outing",
        "outings",
        "Shopping at Rive Gauche",
        false,
        "13:00",
        "2026-11-14",
        "16:00",
      ],
      [
        "outing-2026-11-14-2",
        "outing",
        "outings",
        "Bar",
        false,
        "22:00",
        "2026-11-15",
        "01:30",
      ],
    ]);
  });

  it("shows an outing and a workout started at 01:00 on a log day on the next calendar date, and not on the log day", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 17)),
      outings: [
        {
          description: "Night walk",
          startMinute: 60,
          endMinute: 150,
          people: [],
        },
      ],
    });
    await gym.addWorkout({
      day: unsafeCalendarDate(2026, 11, 17),
      routineId: null,
      startMinute: 60,
      durationSeconds: 20 * 60,
      notes: null,
      sets: [1, 2, 3].map(() => ({
        exerciseId: gym.builtIn("pushUp").id,
        reps: 8,
        seconds: null,
        weightKg: null,
      })),
    });

    const onLogDay = await occurrences("2026-11-17", "2026-11-17");
    const onNextDate = await occurrences("2026-11-18", "2026-11-18");

    expect(
      onLogDay.filter((occurrence) =>
        ["outing", "workout"].includes(occurrence.kind),
      ),
    ).toEqual([]);
    expect(
      onNextDate
        .filter((occurrence) => ["outing", "workout"].includes(occurrence.kind))
        .map((occurrence) => [
          occurrence.title,
          occurrence.startDate,
          occurrence.startTime,
          occurrence.endDate,
          occurrence.endTime,
        ]),
    ).toEqual([
      ["Night walk", "2026-11-18", "01:00", "2026-11-18", "02:30"],
      ["Workout", "2026-11-18", "01:00", "2026-11-18", "01:20"],
    ]);
  });

  it("hides the outings once the Outings source is switched off on every visible calendar", async () => {
    const withoutOutings = { ...EVERY_SOURCE, outings: false };
    await putCalendar(WORK_ID, { ...WORK, sources: withoutOutings });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      visible: true,
      sources: withoutOutings,
    });

    const hidden = await occurrences("2026-11-09", "2026-11-15");
    await putCalendar(WORK_ID, { ...WORK, sources: EVERY_SOURCE });
    const shown = await occurrences("2026-11-09", "2026-11-15");

    expect(hidden.map((occurrence) => occurrence.kind)).toEqual([
      "holiday",
      "run",
    ]);
    expect(shown.map((occurrence) => occurrence.kind)).toEqual([
      "holiday",
      "run",
      "outing",
    ]);
  });

  it("shows each workout at its start time, or all day without one, named after its routine", async () => {
    const pushUp = gym.builtIn("pushUp").id;
    const sets = [1, 2, 3].map(() => ({
      exerciseId: pushUp,
      reps: 8,
      seconds: null,
      weightKg: null,
    }));
    const routine = await gym.addRoutine({
      name: "Home routine",
      restSeconds: 60,
      exercises: [
        { exerciseId: pushUp, sets: 3, reps: 8, seconds: null, weightKg: null },
      ],
    });
    const details = {
      day: unsafeCalendarDate(2026, 11, 10),
      routineId: null,
      startMinute: null,
      durationSeconds: null,
      notes: null,
      sets,
    };
    await gym.addWorkout(details);
    await gym.addWorkout({
      ...details,
      routineId: routine.id,
      startMinute: 18 * 60 + 30,
      durationSeconds: 20 * 60,
    });

    const workouts = (await occurrences("2026-11-10", "2026-11-10")).filter(
      (occurrence) => occurrence.kind === "workout",
    );

    expect(
      workouts.map((occurrence) => [
        occurrence.title,
        occurrence.source,
        occurrence.allDay,
        occurrence.startTime,
        occurrence.endTime,
      ]),
    ).toEqual([
      ["Workout", "workouts", true, null, null],
      ["Home routine", "workouts", false, "18:30", "18:50"],
    ]);
  });

  it("hides the workouts once the Workouts source is switched off on every visible calendar", async () => {
    await gym.addWorkout({
      day: unsafeCalendarDate(2026, 11, 10),
      routineId: null,
      startMinute: 450,
      durationSeconds: null,
      notes: null,
      sets: [
        {
          exerciseId: gym.builtIn("plank").id,
          reps: null,
          seconds: 40,
          weightKg: null,
        },
      ],
    });
    const withoutWorkouts = { ...EVERY_SOURCE, workouts: false };

    const shown = await occurrences("2026-11-10", "2026-11-10");
    await putCalendar(WORK_ID, { ...WORK, sources: withoutWorkouts });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      visible: true,
      sources: withoutWorkouts,
    });
    const hidden = await occurrences("2026-11-10", "2026-11-10");
    await putCalendar(WORK_ID, { ...WORK, sources: EVERY_SOURCE });
    const shownAgain = await occurrences("2026-11-10", "2026-11-10");

    expect(shown.map((occurrence) => occurrence.kind)).toEqual(["workout"]);
    expect(hidden).toEqual([]);
    expect(shownAgain.map((occurrence) => occurrence.kind)).toEqual([
      "workout",
    ]);
  });

  it("shows an automatic item once when two visible calendars include it", async () => {
    const listed = await occurrences("2026-11-09", "2026-11-15");

    expect(listed.map((occurrence) => occurrence.key)).toEqual([
      "holiday-armistice-day@2026-11-11",
      "run-1001",
      "outing-2026-11-13-0",
    ]);
  });

  it("keeps a source that one visible calendar still includes", async () => {
    await putCalendar(WORK_ID, { ...WORK, sources: NO_SOURCE });

    expect(await titles("2026-11-09", "2026-11-15")).toEqual([
      "Armistice Day",
      "Run",
      "Dinner with Anne",
    ]);
  });

  it("leaves out a source that every visible calendar has switched off", async () => {
    const withoutHolidays = { ...EVERY_SOURCE, belgianHolidays: false };
    await putCalendar(WORK_ID, { ...WORK, sources: withoutHolidays });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      sources: withoutHolidays,
    });

    expect(await titles("2026-11-09", "2026-11-15")).toEqual([
      "Run",
      "Dinner with Anne",
    ]);
  });

  it("leaves out the events and the sources of a hidden calendar", async () => {
    await addEvent({
      ...MEETING,
      startDate: "2026-11-12",
      endDate: "2026-11-12",
    });
    await putCalendar(WORK_ID, { ...WORK, visible: false });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      sources: { ...NO_SOURCE, runs: true },
    });

    expect(await titles("2026-11-09", "2026-11-15")).toEqual(["Run"]);
  });

  it("shows nothing automatic when every calendar is hidden", async () => {
    await putCalendar(WORK_ID, { ...WORK, visible: false });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      visible: false,
    });

    expect(await titles("2026-11-09", "2026-11-15")).toEqual([]);
  });

  it("lists the routines when every calendar is hidden and when no calendar shows any source", async () => {
    await addPlan(PLANTS_ON_MONDAY_AND_THURSDAY);
    await addPlan(STRETCHING_THREE_TIMES_A_WEEK);
    await addEvent(MEETING);
    expect(await routinesOfThreeWeeks()).toEqual({
      kinds: ["event", "plan"],
      ...ROUTINES_OF_THREE_WEEKS,
    });

    await putCalendar(WORK_ID, { ...WORK, visible: false });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      visible: false,
    });
    expect(await routinesOfThreeWeeks()).toEqual({
      kinds: ["plan"],
      ...ROUTINES_OF_THREE_WEEKS,
    });

    await putCalendar(WORK_ID, { ...WORK, sources: NO_SOURCE });
    await putCalendar(PERSONAL_ID, {
      name: "My calendar",
      color: "sleep",
      visible: true,
      sources: NO_SOURCE,
    });
    expect(await routinesOfThreeWeeks()).toEqual({
      kinds: ["event", "plan"],
      ...ROUTINES_OF_THREE_WEEKS,
    });
  });

  it("lists the routines when there is no calendar at all", async () => {
    await addPlan(PLANTS_ON_MONDAY_AND_THURSDAY);
    await addPlan(STRETCHING_THREE_TIMES_A_WEEK);
    await addEvent(MEETING);
    vi.spyOn(calendars, "list").mockResolvedValue([]);

    expect(await routinesOfThreeWeeks()).toEqual({
      kinds: ["plan"],
      ...ROUTINES_OF_THREE_WEEKS,
    });
  });

  it("lists the routines beside the events, the holidays, the runs and the outings, each under no calendar and no source", async () => {
    await addPlan({
      ...PLANTS_ON_MONDAY_AND_THURSDAY,
      rhythm: { kind: "weekdays", weekdays: [6], startTime: "09:00" },
    });
    await addPlan(STRETCHING_THREE_TIMES_A_WEEK);

    const week = await listed("2026-11-09", "2026-11-15");

    expect(
      week.occurrences.map((occurrence) => [
        occurrence.kind,
        occurrence.title,
        occurrence.startDate,
        occurrence.startTime,
        occurrence.calendarId,
        occurrence.source,
      ]),
    ).toEqual([
      ["holiday", "Armistice Day", "2026-11-11", null, null, "belgianHolidays"],
      ["run", "Run", "2026-11-12", "18:30", null, "runs"],
      ["outing", "Dinner with Anne", "2026-11-13", "19:30", null, "outings"],
      ["plan", "Water the plants", "2026-11-14", "09:00", null, null],
    ]);
    expect(
      week.periods.map((period) => [
        period.title,
        period.from,
        period.to,
        period.target,
        period.amount,
        period.toActOn?.onAnyDay,
      ]),
    ).toEqual([["Stretching", "2026-11-14", "2026-11-15", 1, 0, true]]);
  });

  it("gives no period and no routine once the plans are archived", async () => {
    const plants = await addPlan(PLANTS_ON_MONDAY_AND_THURSDAY);
    const stretching = await addPlan(STRETCHING_THREE_TIMES_A_WEEK);
    for (const plan of [plants, stretching]) {
      await request(api.server)
        .put(`/api/plans/${String(plan.id)}/status`)
        .send({ status: "archived" })
        .expect(200);
    }

    expect(await routinesOfThreeWeeks()).toEqual({
      kinds: [],
      occurrences: [],
      periods: [],
    });
  });

  it("answers for a range in the future", async () => {
    expect(await titles("2027-07-19", "2027-07-25")).toEqual(["National Day"]);
  });

  it("accepts 400 days and refuses 401", async () => {
    await request(api.server)
      .get("/api/calendar/occurrences?from=2026-01-01&to=2027-02-04")
      .expect(200);

    const response = await request(api.server)
      .get("/api/calendar/occurrences?from=2026-01-01&to=2027-02-05")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "the range must cover at most 400 days" },
    ]);
  });

  it("refuses a range that ends before it starts, and malformed dates", async () => {
    const backwards = await request(api.server)
      .get("/api/calendar/occurrences?from=2026-11-15&to=2026-11-09")
      .expect(400);
    const malformed = await request(api.server)
      .get("/api/calendar/occurrences?from=today&to=2026-11-09")
      .expect(400);
    const missing = await request(api.server)
      .get("/api/calendar/occurrences?from=2026-11-09")
      .expect(400);

    expect(issuesOf(backwards)).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
    expect(pathsOf(malformed)).toEqual(["from"]);
    expect(pathsOf(missing)).toEqual(["to"]);
  });
});

describe("GET /api/calendar/day-marks", () => {
  async function marked(from: string, to: string) {
    const response = await request(api.server)
      .get(`/api/calendar/day-marks?from=${from}&to=${to}`)
      .expect(200);
    return parseBody(response, dayMarksResponseSchema);
  }

  it("gives the reasons of each marked day of Belgium, and leaves out the other days", async () => {
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 11)),
      drinks: [
        { type: "beer", sizeMl: 330, quantity: 2, abvPercent: 5 },
        { type: "soda", sizeMl: 330, quantity: 1, abvPercent: null },
      ],
    });
    await addEvent({
      calendarId: WORK_ID,
      title: "Leave",
      allDay: true,
      dayOff: true,
      startDate: "2026-11-12",
      endDate: "2026-11-12",
    });

    expect(await marked("2026-11-10", "2026-11-14")).toEqual({
      country: "BE",
      from: "2026-11-10",
      to: "2026-11-14",
      days: [
        {
          date: "2026-11-11",
          publicDays: [{ key: "armistice-day", kind: "holiday" }],
          dayOff: false,
          outings: 0,
          alcoholicDrinks: 2,
        },
        {
          date: "2026-11-12",
          publicDays: [],
          dayOff: true,
          outings: 0,
          alcoholicDrinks: 0,
        },
        {
          date: "2026-11-13",
          publicDays: [],
          dayOff: false,
          outings: 1,
          alcoholicDrinks: 0,
        },
      ],
    });
  });

  it("names the eves, and keeps a day off of a hidden calendar", async () => {
    await addEvent({
      calendarId: WORK_ID,
      title: "Leave",
      allDay: true,
      dayOff: true,
      startDate: "2026-12-30",
      endDate: "2026-12-30",
    });
    await request(api.server)
      .put(`/api/calendar/calendars/${String(WORK_ID)}`)
      .send({ ...WORK, visible: false })
      .expect(200);

    expect(
      (await marked("2026-12-24", "2026-12-31")).days.map(
        ({ date, publicDays, dayOff }) => [
          date,
          publicDays.map(({ key }) => key).join(),
          dayOff,
        ],
      ),
    ).toEqual([
      ["2026-12-24", "christmas-eve", false],
      ["2026-12-25", "christmas-day", false],
      ["2026-12-30", "", true],
      ["2026-12-31", "new-years-eve", false],
    ]);
  });

  it("accepts 400 days and refuses 401, or a range that ends before it starts", async () => {
    await request(api.server)
      .get("/api/calendar/day-marks?from=2026-01-01&to=2027-02-04")
      .expect(200);
    const long = await request(api.server)
      .get("/api/calendar/day-marks?from=2026-01-01&to=2027-02-05")
      .expect(400);
    const backwards = await request(api.server)
      .get("/api/calendar/day-marks?from=2026-11-15&to=2026-11-09")
      .expect(400);

    expect(issuesOf(long)).toEqual([
      { path: "to", message: "the range must cover at most 400 days" },
    ]);
    expect(issuesOf(backwards)).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
  });
});
