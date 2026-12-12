import {
  apiErrorResponseSchema,
  coinsResponseSchema,
  occurrencesResponseSchema,
  planDayResponseSchema,
  planOccurrenceResponseSchema,
  planPresetsResponseSchema,
  planPreviewResponseSchema,
  planSchema,
  planStatisticsResponseSchema,
  plansResponseSchema,
  scoreResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  FakeCalendarEventRepository,
  FakeCalendarRepository,
} from "../../../test/fake-calendar-repositories.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeFreshStartRepository } from "../../../test/fake-fresh-start-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "../../../test/fake-learning-repositories.js";
import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity } from "../../../test/garmin-records.js";
import { day } from "../../../test/plan-samples.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const NOON = "T11:00:00Z";

function times(amount: number, changes: Record<string, unknown> = {}) {
  return {
    kind: "frequency",
    period: "week",
    unit: "times",
    amount,
    ...changes,
  };
}

const TIDY = {
  category: "home",
  name: "Tidy the room",
  rhythm: times(1),
};

const STRETCHING = {
  category: "other",
  name: "Stretching",
  rhythm: times(3),
};

const PLANTS_ON_TUESDAY = {
  category: "home",
  name: "Water the plants",
  rhythm: { kind: "weekdays", weekdays: [2] },
};

const GYM_ON_TUESDAY = {
  category: "gym",
  name: "Gym",
  rhythm: {
    kind: "weekdays",
    weekdays: [2],
    startTime: "19:00",
    endTime: "20:00",
  },
};

const READING = {
  category: "reading",
  name: "Read",
  rhythm: { kind: "frequency", period: "week", unit: "pages", amount: 70 },
};

let clock: FixedClock;
let plans: FakePlanRepository;
let gym: FakeGymRepository;
let garminRecords: FakeGarminRecordRepository;
let calendars: FakeCalendarRepository;
let learning: FakeLearningStore;
let freshStart: FakeFreshStartRepository;
let api: TestApi;

beforeEach(async () => {
  clock = new FixedClock(new Date(`2026-12-01${NOON}`));
  plans = new FakePlanRepository();
  gym = new FakeGymRepository();
  garminRecords = new FakeGarminRecordRepository();
  freshStart = new FakeFreshStartRepository();
  learning = createFakeLearningStore();
  const calendarEvents = new FakeCalendarEventRepository();
  calendars = new FakeCalendarRepository(calendarEvents);
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
    plans,
    gym,
    garminRecords,
    calendars,
    calendarEvents,
    learning,
    freshStart,
  });
});

afterEach(async () => {
  await api.app.close();
});

function moveTo(date: string): void {
  clock.moveTo(new Date(`${date}${NOON}`));
}

async function addPlan(plan: Record<string, unknown>) {
  const response = await request(api.server)
    .post("/api/plans")
    .send(plan)
    .expect(201);
  return parseBody(response, planSchema);
}

async function listPlans() {
  return parseBody(
    await request(api.server).get("/api/plans").expect(200),
    plansResponseSchema,
  );
}

async function previewOf(draft: Record<string, unknown>) {
  return parseBody(
    await request(api.server)
      .post("/api/plans/preview")
      .send(draft)
      .expect(200),
    planPreviewResponseSchema,
  );
}

async function planDay(date?: string) {
  return parseBody(
    await request(api.server)
      .get(
        date === undefined ? "/api/plans/day" : `/api/plans/day?date=${date}`,
      )
      .expect(200),
    planDayResponseSchema,
  );
}

async function act(
  planId: number,
  dueOn: string,
  body: Record<string, unknown>,
  status = 200,
) {
  return request(api.server)
    .put(`/api/plans/${String(planId)}/occurrences/${dueOn}`)
    .send(body)
    .expect(status);
}

async function done(planId: number, dueOn: string, doneOn?: string) {
  return parseBody(
    await act(planId, dueOn, {
      action: "done",
      ...(doneOn === undefined ? {} : { doneOn }),
    }),
    planOccurrenceResponseSchema,
  ).occurrence;
}

async function calendarBetween(from: string, to: string) {
  return parseBody(
    await request(api.server)
      .get(`/api/calendar/occurrences?from=${from}&to=${to}`)
      .expect(200),
    occurrencesResponseSchema,
  );
}

async function planOccurrencesBetween(from: string, to: string) {
  return (await calendarBetween(from, to)).occurrences.filter(
    (occurrence) => occurrence.kind === "plan",
  );
}

async function coinEntries() {
  return parseBody(
    await request(api.server).get("/api/milestones/coins").expect(200),
    coinsResponseSchema,
  ).entries;
}

async function homeUpkeep(date?: string) {
  const body = parseBody(
    await request(api.server)
      .get(`/api/score${date === undefined ? "" : `?date=${date}`}`)
      .expect(200),
    scoreResponseSchema,
  );
  return body.pillars[0]?.criteria.find(
    (criterion) => criterion.key === "homeUpkeep",
  );
}

function pathsOf(response: request.Response): readonly string[] {
  return parseBody(response, apiErrorResponseSchema).error.issues.map(
    (issue) => issue.path,
  );
}

async function gymSessionToday(): Promise<void> {
  const exerciseId = gym.builtIn("pushUp").id;
  await request(api.server)
    .post("/api/gym/workouts")
    .send({
      sets: [1, 2, 3].map(() => ({ exerciseId, reps: 8 })),
    })
    .expect(201);
}

async function pagesReadOn(date: string, page: number): Promise<void> {
  const book = await learning.books.add({
    title: "Project Hail Mary",
    authors: [],
    language: "english",
    pageCount: 400,
    status: "in_progress",
    finishedOn: null,
    openLibraryWorkKey: null,
    openLibraryEditionKey: null,
    cover: null,
  });
  await learning.books.saveMark(book.id, { day: day(date), page });
}

describe("GET /api/plans/presets", () => {
  it("offers the four home tasks with their rhythms", async () => {
    const body = parseBody(
      await request(api.server).get("/api/plans/presets").expect(200),
      planPresetsResponseSchema,
    );
    const frequency = (period: string, everyWeeks: number) => ({
      kind: "frequency",
      period,
      everyWeeks,
      unit: "times",
      amount: 1,
    });

    expect(body.presets.map((preset) => [preset.name, preset.rhythm])).toEqual([
      ["Tidy the room", frequency("week", 1)],
      ["Vacuum", frequency("week", 2)],
      ["Clean", frequency("week", 2)],
      ["Change the sheets", frequency("month", 1)],
    ]);
    expect(body.presets.map((preset) => preset.category)).toEqual([
      "home",
      "home",
      "home",
      "home",
    ]);
  });
});

describe("POST and PUT /api/plans", () => {
  it("adds a plan on fixed days and lists it with its next occurrence, its actions and its streak", async () => {
    const plan = await addPlan(PLANTS_ON_TUESDAY);

    expect(plan).toMatchObject({
      id: 1,
      category: "home",
      name: "Water the plants",
      link: null,
      linkName: null,
      status: "active",
      activeFrom: "2026-12-01",
      rhythm: {
        kind: "weekdays",
        weekdays: [2],
        everyWeeks: 1,
        startTime: null,
        endTime: null,
        endsOn: null,
      },
      period: null,
      streak: { current: 0, best: 0 },
      recent: [],
      next: {
        state: "planned",
        dueOn: "2026-12-01",
        plannedOn: "2026-12-01",
        shownOn: "2026-12-01",
        windowEnd: "2026-12-01",
        onAnyDay: false,
        goal: null,
        actions: ["done", "decline", "postpone"],
        doneWithin: { from: "2026-12-01", to: "2026-12-01" },
        postponeWithin: { from: "2026-12-01", to: "2026-12-07" },
      },
    });
    expect((await listPlans()).plans).toEqual([plan]);
  });

  it("answers the days, the weeks between them and the end date of fixed days", async () => {
    const plan = await addPlan({
      ...GYM_ON_TUESDAY,
      rhythm: {
        ...GYM_ON_TUESDAY.rhythm,
        weekdays: [4, 2],
        everyWeeks: 2,
        endsOn: "2027-03-31",
      },
    });

    expect(plan.rhythm).toEqual({
      kind: "weekdays",
      weekdays: [2, 4],
      everyWeeks: 2,
      startTime: "19:00",
      endTime: "20:00",
      endsOn: "2027-03-31",
    });
  });

  it("adds a frequency counted in times and answers its period, with the time to act on", async () => {
    const plan = await addPlan(STRETCHING);

    expect(plan.rhythm).toEqual({
      kind: "frequency",
      period: "week",
      everyWeeks: 1,
      unit: "times",
      amount: 3,
    });
    expect(plan.period).toMatchObject({
      planId: plan.id,
      category: "other",
      title: "Stretching",
      from: "2026-12-01",
      to: "2026-12-06",
      unit: "times",
      target: 3,
      amount: 0,
      percent: 0,
      declined: 0,
      missed: 0,
      standing: "open",
      toActOn: {
        state: "planned",
        dueOn: "2026-12-01",
        plannedOn: "2026-12-06",
        windowStart: "2026-12-01",
        windowEnd: "2026-12-06",
        onAnyDay: true,
        goal: null,
        actions: ["done", "decline"],
        doneWithin: { from: "2026-12-01", to: "2026-12-01" },
        postponeWithin: null,
      },
    });
    expect(plan.next).toEqual(plan.period?.toActOn);
  });

  it("adds a frequency counted in pages and answers its period, with its progress as a goal", async () => {
    moveTo("2026-11-30");
    const plan = await addPlan(READING);
    await pagesReadOn("2026-12-01", 35);
    moveTo("2026-12-01");

    const [listed] = (await listPlans()).plans;

    expect(listed?.id).toBe(plan.id);
    expect(listed?.period).toMatchObject({
      title: "Read",
      from: "2026-11-30",
      to: "2026-12-06",
      unit: "pages",
      target: 70,
      amount: 35,
      percent: 50,
      standing: "open",
      toActOn: {
        dueOn: "2026-12-06",
        onAnyDay: false,
        goal: {
          period: "week",
          unit: "pages",
          target: 70,
          amount: 35,
          percent: 50,
        },
      },
    });
  });

  it("adds a plan of the category other, confirmed by hand and without a link", async () => {
    const stretching = await addPlan(STRETCHING);
    const walk = await addPlan({
      category: "other",
      name: "Evening walk",
      rhythm: { kind: "weekdays", weekdays: [2, 5] },
    });

    expect([stretching, walk]).toMatchObject([
      { category: "other", link: null, linkName: null, targetKm: null },
      { category: "other", link: null, next: { dueOn: "2026-12-01" } },
    ]);
    expect(await done(walk.id, "2026-12-01")).toMatchObject({
      category: "other",
      state: "done",
      resolvedBy: "manual",
    });

    const send = (body: Record<string, unknown>) =>
      request(api.server).post("/api/plans").send(body).expect(400);
    expect(
      pathsOf(await send({ ...STRETCHING, link: { kind: "routine", id: 1 } })),
    ).toEqual(["link.kind"]);
    expect(
      pathsOf(
        await send({ ...STRETCHING, rhythm: times(20, { unit: "pages" }) }),
      ),
    ).toEqual(["rhythm.unit"]);
    expect(pathsOf(await send({ ...STRETCHING, targetKm: 5 }))).toEqual([
      "targetKm",
    ]);
  });

  it("refuses a shape its category cannot take, an unknown field and a start in the past", async () => {
    const send = (body: Record<string, unknown>) =>
      request(api.server).post("/api/plans").send(body).expect(400);

    expect(
      pathsOf(await send({ ...TIDY, rhythm: times(100, { unit: "pages" }) })),
    ).toEqual(["rhythm.unit"]);
    expect(pathsOf(await send({ ...TIDY, colour: "blue" }))).toEqual([""]);
    expect(pathsOf(await send({ ...TIDY, startsOn: "2026-11-30" }))).toEqual([
      "startsOn",
    ]);
    expect(pathsOf(await send({ ...TIDY, rhythm: times(8) }))).toEqual([
      "rhythm.amount",
    ]);
  });

  it("refuses the rhythms that no longer exist, the unit runs and a count of weeks out of bounds", async () => {
    const send = (rhythm: Record<string, unknown>, category = "home") =>
      request(api.server)
        .post("/api/plans")
        .send({ category, name: "Refused", rhythm })
        .expect(400);

    for (const rhythm of [
      { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
      { kind: "monthly", dayOfMonth: 1, toleranceDays: 3 },
      { kind: "goal", period: "week", unit: "times", amount: 1 },
    ]) {
      expect(pathsOf(await send(rhythm))).toEqual(["rhythm.kind"]);
    }
    expect(
      pathsOf(
        await send({ kind: "weekdays", weekdays: [2], toleranceDays: 3 }),
      ),
    ).toEqual(["rhythm"]);
    expect(pathsOf(await send(times(2, { unit: "runs" }), "running"))).toEqual([
      "rhythm.unit",
    ]);
    expect(
      pathsOf(await send({ kind: "weekdays", weekdays: [2], everyWeeks: 13 })),
    ).toEqual(["rhythm.everyWeeks"]);
    expect(pathsOf(await send(times(1, { everyWeeks: 5 })))).toEqual([
      "rhythm.everyWeeks",
    ]);
    expect(
      pathsOf(await send(times(1, { period: "month", everyWeeks: 2 }))),
    ).toEqual(["rhythm.everyWeeks"]);
    expect(await plans.list()).toEqual([]);
  });

  it("refuses an end date before the first day, when adding and when replacing", async () => {
    const endingOn = (endsOn: string) => ({
      ...PLANTS_ON_TUESDAY,
      rhythm: { ...PLANTS_ON_TUESDAY.rhythm, endsOn },
    });

    expect(
      pathsOf(
        await request(api.server)
          .post("/api/plans")
          .send(endingOn("2026-11-30"))
          .expect(400),
      ),
    ).toEqual(["rhythm.endsOn"]);
    expect(
      pathsOf(
        await request(api.server)
          .post("/api/plans")
          .send({ ...endingOn("2026-12-07"), startsOn: "2026-12-08" })
          .expect(400),
      ),
    ).toEqual(["rhythm.endsOn"]);

    const plan = await addPlan(endingOn("2026-12-01"));
    expect(plan.rhythm).toMatchObject({ endsOn: "2026-12-01" });
    moveTo("2026-12-03");
    expect(
      pathsOf(
        await request(api.server)
          .put(`/api/plans/${String(plan.id)}`)
          .send(endingOn("2026-12-02"))
          .expect(400),
      ),
    ).toEqual(["rhythm.endsOn"]);
  });

  it("replaces a plan, pauses it, archives it and restores it", async () => {
    const plan = await addPlan(GYM_ON_TUESDAY);
    const put = async (path: string, body: Record<string, unknown>) =>
      parseBody(
        await request(api.server)
          .put(`/api/plans/${String(plan.id)}${path}`)
          .send(body)
          .expect(200),
        planSchema,
      );

    const renamed = await put("", { ...GYM_ON_TUESDAY, name: "Evening gym" });
    expect(renamed.name).toBe("Evening gym");
    expect(renamed.next?.title).toBe("Evening gym");

    const paused = await put("/status", { status: "paused" });
    expect(paused).toMatchObject({
      status: "paused",
      pausedOn: "2026-12-01",
      next: null,
    });

    const archived = await put("/status", { status: "archived" });
    expect(archived).toMatchObject({
      status: "archived",
      archivedOn: "2026-12-01",
    });

    const restored = await put("/status", { status: "active" });
    expect(restored).toMatchObject({
      status: "active",
      pausedOn: null,
      archivedOn: null,
      next: { dueOn: "2026-12-01" },
    });

    await request(api.server)
      .put("/api/plans/99/status")
      .send({ status: "paused" })
      .expect(404);
  });
});

describe("POST /api/plans/preview", () => {
  it("answers 200 with the next five dates of fixed days, and stores nothing", async () => {
    expect(
      await previewOf({
        ...PLANTS_ON_TUESDAY,
        rhythm: { kind: "weekdays", weekdays: [2, 4] },
      }),
    ).toEqual({
      dates: [
        "2026-12-01",
        "2026-12-03",
        "2026-12-08",
        "2026-12-10",
        "2026-12-15",
      ],
      periods: [],
    });
    expect(
      (
        await previewOf({
          ...GYM_ON_TUESDAY,
          rhythm: {
            ...GYM_ON_TUESDAY.rhythm,
            everyWeeks: 2,
            endsOn: "2026-12-31",
          },
        })
      ).dates,
    ).toEqual(["2026-12-01", "2026-12-15", "2026-12-29"]);
    expect((await listPlans()).plans).toEqual([]);
    expect(await plans.listOccurrences()).toEqual([]);
  });

  it("answers the next five periods of a frequency, the first one in proportion to the days left", async () => {
    moveTo("2026-12-03");

    expect(await previewOf(STRETCHING)).toEqual({
      dates: [],
      periods: [
        { from: "2026-12-03", to: "2026-12-06", amount: 2 },
        { from: "2026-12-07", to: "2026-12-13", amount: 3 },
        { from: "2026-12-14", to: "2026-12-20", amount: 3 },
        { from: "2026-12-21", to: "2026-12-27", amount: 3 },
        { from: "2026-12-28", to: "2027-01-03", amount: 3 },
      ],
    });
    expect((await previewOf(READING)).periods.slice(0, 2)).toEqual([
      { from: "2026-12-03", to: "2026-12-06", amount: 40 },
      { from: "2026-12-07", to: "2026-12-13", amount: 70 },
    ]);
    expect(
      (
        await previewOf({ ...TIDY, rhythm: times(1, { period: "month" }) })
      ).periods.slice(0, 2),
    ).toEqual([
      { from: "2026-12-03", to: "2026-12-31", amount: 1 },
      { from: "2027-01-01", to: "2027-01-31", amount: 1 },
    ]);
  });

  it("keeps the count of an edited plan whose dates are unchanged, and leaves out a day already done", async () => {
    const everyTwoWeeks = {
      ...PLANTS_ON_TUESDAY,
      rhythm: { kind: "weekdays", weekdays: [2], everyWeeks: 2 },
    };
    const plan = await addPlan(everyTwoWeeks);
    await done(plan.id, "2026-12-01");

    expect(
      (await previewOf({ ...everyTwoWeeks, planId: plan.id })).dates,
    ).toEqual([
      "2026-12-15",
      "2026-12-29",
      "2027-01-12",
      "2027-01-26",
      "2027-02-09",
    ]);

    moveTo("2026-12-08");
    const renamed = { ...everyTwoWeeks, name: "Water every plant" };
    expect((await previewOf({ ...renamed, planId: plan.id })).dates[0]).toBe(
      "2026-12-15",
    );
    expect((await previewOf(renamed)).dates[0]).toBe("2026-12-08");
    expect((await previewOf({ ...renamed, planId: null })).dates[0]).toBe(
      "2026-12-08",
    );
    expect(
      (
        await previewOf({
          ...renamed,
          rhythm: { kind: "weekdays", weekdays: [3], everyWeeks: 2 },
          planId: plan.id,
        })
      ).dates[0],
    ).toBe("2026-12-09");
    expect((await listPlans()).plans[0]?.name).toBe("Water the plants");
  });

  it("answers 400 for an invalid draft", async () => {
    const send = (body: Record<string, unknown>) =>
      request(api.server).post("/api/plans/preview").send(body).expect(400);

    expect(pathsOf(await send({ ...TIDY, name: "" }))).toEqual(["name"]);
    expect(pathsOf(await send({ ...TIDY, name: "   " }))).toEqual(["name"]);
    expect(
      pathsOf(
        await send({
          ...TIDY,
          rhythm: { kind: "interval", every: 10, unit: "days" },
        }),
      ),
    ).toEqual(["rhythm.kind"]);
    expect(
      pathsOf(
        await send({
          ...PLANTS_ON_TUESDAY,
          rhythm: { kind: "weekdays", weekdays: [] },
        }),
      ),
    ).toEqual(["rhythm.weekdays"]);
    expect(pathsOf(await send({ ...TIDY, rhythm: times(8) }))).toEqual([
      "rhythm.amount",
    ]);
    expect(pathsOf(await send({ ...TIDY, planId: 0 }))).toEqual(["planId"]);
    expect(pathsOf(await send({ ...TIDY, startsOn: "2026-12-05" }))).toEqual([
      "",
    ]);
    expect(pathsOf(await send({}))).toEqual(["category", "name", "rhythm"]);
  });
});

describe("PUT /api/plans/:id/occurrences/:dueOn", () => {
  it("marks an occurrence done, declines one and postpones one", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    const gymPlan = await addPlan(GYM_ON_TUESDAY);

    expect(await done(plants.id, "2026-12-01")).toMatchObject({
      state: "done",
      doneOn: "2026-12-01",
      resolvedBy: "manual",
      actions: ["decline", "reset"],
    });

    const postponed = parseBody(
      await act(gymPlan.id, "2026-12-01", {
        action: "postpone",
        to: "2026-12-03",
      }),
      planOccurrenceResponseSchema,
    ).occurrence;
    expect(postponed).toMatchObject({
      state: "postponed",
      dueOn: "2026-12-01",
      plannedOn: "2026-12-03",
      shownOn: "2026-12-03",
      postponedFrom: "2026-12-01",
      startTime: "19:00",
      endTime: "20:00",
    });

    const declined = parseBody(
      await act(gymPlan.id, "2026-12-08", { action: "decline" }),
      planOccurrenceResponseSchema,
    ).occurrence;
    expect(declined).toMatchObject({ state: "declined", resolvedBy: "manual" });
  });

  it("offers Done for a fixed day on that day only, or once it is postponed to today", async () => {
    const gymPlan = await addPlan(GYM_ON_TUESDAY);
    await done(gymPlan.id, "2026-12-01");
    moveTo("2026-12-03");

    const ahead = (await listPlans()).plans[0]?.next;
    expect(ahead).toMatchObject({
      dueOn: "2026-12-08",
      actions: ["decline", "postpone"],
      doneWithin: null,
    });
    expect(
      pathsOf(await act(gymPlan.id, "2026-12-08", { action: "done" }, 400)),
    ).toEqual(["action"]);

    await act(gymPlan.id, "2026-12-08", {
      action: "postpone",
      to: "2026-12-03",
    });
    expect((await listPlans()).plans[0]?.next).toMatchObject({
      dueOn: "2026-12-08",
      plannedOn: "2026-12-03",
      state: "postponed",
      doneWithin: { from: "2026-12-03", to: "2026-12-03" },
    });
    expect(await done(gymPlan.id, "2026-12-08")).toMatchObject({
      state: "done",
      doneOn: "2026-12-03",
    });
  });

  it("offers Done for a time of a period on any day of the period up to today, and never Postpone", async () => {
    const stretching = await addPlan(STRETCHING);
    moveTo("2026-12-04");

    const toActOn = (await listPlans()).plans[0]?.period?.toActOn;
    expect(toActOn).toMatchObject({
      dueOn: "2026-12-01",
      onAnyDay: true,
      actions: ["done", "decline"],
      doneWithin: { from: "2026-12-01", to: "2026-12-04" },
      postponeWithin: null,
    });
    expect(
      pathsOf(
        await act(
          stretching.id,
          "2026-12-01",
          { action: "postpone", to: "2026-12-05" },
          400,
        ),
      ),
    ).toEqual(["action"]);
    expect(
      pathsOf(
        await act(
          stretching.id,
          "2026-12-01",
          { action: "done", doneOn: "2026-12-05" },
          400,
        ),
      ),
    ).toEqual(["doneOn"]);

    expect(await done(stretching.id, "2026-12-01", "2026-12-02")).toMatchObject(
      {
        state: "done",
        doneOn: "2026-12-02",
        shownOn: "2026-12-02",
        onAnyDay: true,
        goal: null,
        actions: ["decline", "reset"],
      },
    );
    expect((await listPlans()).plans[0]?.period).toMatchObject({
      target: 3,
      amount: 1,
      percent: 33,
      standing: "open",
      toActOn: { dueOn: "2026-12-02", state: "planned" },
    });
  });

  it("refuses an action the occurrence cannot take, a bad date and an unknown plan", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);

    expect(
      pathsOf(await act(plants.id, "2026-12-08", { action: "done" }, 400)),
    ).toEqual(["action"]);
    expect(
      pathsOf(
        await act(
          plants.id,
          "2026-12-01",
          { action: "done", doneOn: "2026-12-02" },
          400,
        ),
      ),
    ).toEqual(["doneOn"]);
    expect(
      pathsOf(await act(plants.id, "2026-12-01", { action: "archive" }, 400)),
    ).toEqual(["action"]);
    expect(
      pathsOf(await act(plants.id, "2026-12-02", { action: "decline" }, 400)),
    ).toEqual(["dueOn"]);
    expect(
      parseBody(
        await act(99, "2026-12-01", { action: "decline" }),
        planOccurrenceResponseSchema,
      ).occurrence,
    ).toBeNull();
  });
});

describe("automatic validation over HTTP", () => {
  it("validates today's gym occurrence right after a session is saved", async () => {
    const plan = await addPlan(GYM_ON_TUESDAY);

    await gymSessionToday();

    const listed = (await listPlans()).plans.find(({ id }) => id === plan.id);
    expect(listed?.recent).toEqual([
      {
        dueOn: "2026-12-01",
        shownOn: "2026-12-01",
        state: "done",
        postponed: false,
      },
    ]);
    expect(listed?.streak.current).toBe(1);
    expect(await coinEntries()).toMatchObject([
      { kind: "plan-occurrence", amount: 5, label: "Gym", date: "2026-12-01" },
    ]);
  });

  it("validates a running occurrence from a synced run, and keeps a manual decline over it", async () => {
    moveTo("2026-12-05");
    const run = await addPlan({
      category: "running",
      name: "Long run",
      rhythm: { kind: "weekdays", weekdays: [6] },
      targetKm: 8,
    });
    await garminRecords.upsertActivities(
      [testActivity(1, day("2026-12-05"), { distanceM: 8300 })],
      clock.now(),
    );

    expect((await listPlans()).plans[0]?.recent[0]?.state).toBe("done");

    await act(run.id, "2026-12-05", { action: "decline" });
    expect((await listPlans()).plans[0]?.recent[0]?.state).toBe("declined");
  });
});

describe("plans in the calendar", () => {
  it("shows the occurrences of the range with their state and their actions, under no calendar and no source", async () => {
    const plan = await addPlan(GYM_ON_TUESDAY);
    await act(plan.id, "2026-12-01", { action: "postpone", to: "2026-12-03" });
    await act(plan.id, "2026-12-08", { action: "decline" });

    const occurrences = await planOccurrencesBetween(
      "2026-12-01",
      "2026-12-16",
    );

    expect(
      occurrences.map((occurrence) => [
        occurrence.key,
        occurrence.source,
        occurrence.calendarId,
        occurrence.startDate,
        occurrence.startTime,
        occurrence.endTime,
        occurrence.plan?.state,
      ]),
    ).toEqual([
      [
        "plan-1@2026-12-01",
        null,
        null,
        "2026-12-03",
        "19:00",
        "20:00",
        "postponed",
      ],
      [
        "plan-1@2026-12-08",
        null,
        null,
        "2026-12-08",
        "19:00",
        "20:00",
        "declined",
      ],
      [
        "plan-1@2026-12-15",
        null,
        null,
        "2026-12-15",
        "19:00",
        "20:00",
        "planned",
      ],
    ]);
    expect(occurrences[0]?.plan).toMatchObject({
      category: "gym",
      postponedFrom: "2026-12-01",
      onAnyDay: false,
      actions: ["done", "decline", "postpone", "reset"],
    });
  });

  it("stays listed once the calendar is hidden, keeps a paused plan up to its pause and leaves out an archived plan", async () => {
    const plan = await addPlan(PLANTS_ON_TUESDAY);
    const [calendar] = await calendars.list();
    if (calendar === undefined) {
      throw new Error("The test calendar is missing");
    }
    await request(api.server)
      .put(`/api/calendar/calendars/${String(calendar.id)}`)
      .send({ name: calendar.name, color: calendar.color, visible: false })
      .expect(200);
    expect(
      (await planOccurrencesBetween("2026-12-01", "2026-12-14")).map(
        (occurrence) => occurrence.startDate,
      ),
    ).toEqual(["2026-12-01", "2026-12-08"]);

    moveTo("2026-12-03");
    const setStatus = (status: string) =>
      request(api.server)
        .put(`/api/plans/${String(plan.id)}/status`)
        .send({ status })
        .expect(200);
    await setStatus("paused");
    expect(
      (await planOccurrencesBetween("2026-12-01", "2026-12-14")).map(
        (occurrence) => [occurrence.startDate, occurrence.plan?.state],
      ),
    ).toEqual([["2026-12-01", "missed"]]);

    await setStatus("archived");
    const listed = await calendarBetween("2026-12-01", "2026-12-31");
    expect(listed.occurrences).toEqual([]);
    expect(listed.periods).toEqual([]);
  });

  it("shows a missed occurrence and a time on the day it was done, and reports the frequencies through the periods", async () => {
    await addPlan(GYM_ON_TUESDAY);
    await addPlan({ category: "running", name: "Runs", rhythm: times(2) });
    await addPlan(READING);
    await garminRecords.upsertActivities(
      [testActivity(1, day("2026-12-02"), { distanceM: 5000 })],
      clock.now(),
    );
    await pagesReadOn("2026-12-02", 30);
    moveTo("2026-12-03");

    const listed = await calendarBetween("2026-12-01", "2026-12-06");

    expect(
      listed.occurrences
        .filter((occurrence) => occurrence.kind === "plan")
        .map((occurrence) => [
          occurrence.title,
          occurrence.startDate,
          occurrence.allDay,
          occurrence.plan?.state,
          occurrence.plan?.onAnyDay,
          occurrence.plan?.goal,
        ]),
    ).toEqual([
      ["Gym", "2026-12-01", false, "missed", false, null],
      ["Runs", "2026-12-02", true, "done", true, null],
    ]);
    expect(
      listed.periods.map((period) => [
        period.title,
        period.from,
        period.to,
        period.unit,
        period.target,
        period.amount,
        period.percent,
        period.standing,
        period.toActOn?.onAnyDay,
        period.toActOn?.goal,
      ]),
    ).toEqual([
      [
        "Runs",
        "2026-12-01",
        "2026-12-06",
        "times",
        2,
        1,
        50,
        "open",
        true,
        null,
      ],
      [
        "Read",
        "2026-12-01",
        "2026-12-06",
        "pages",
        60,
        30,
        50,
        "open",
        false,
        { period: "week", unit: "pages", target: 60, amount: 30, percent: 50 },
      ],
    ]);
  });

  it("gives the periods that overlap the range, one per week of a weekly frequency", async () => {
    await addPlan(TIDY);

    const periodsBetween = async (from: string, to: string) =>
      (await calendarBetween(from, to)).periods.map((period) => [
        period.from,
        period.to,
      ]);

    expect(await periodsBetween("2026-12-06", "2026-12-14")).toEqual([
      ["2026-12-01", "2026-12-06"],
      ["2026-12-07", "2026-12-13"],
      ["2026-12-14", "2026-12-20"],
    ]);
    expect(await periodsBetween("2026-11-23", "2026-11-30")).toEqual([]);
    expect(await planOccurrencesBetween("2026-12-01", "2026-12-20")).toEqual(
      [],
    );
  });
});

describe("GET /api/plans/day", () => {
  it("lists what is planned today, the periods of the day, and nothing of them on another day", async () => {
    await addPlan(TIDY);
    moveTo("2026-12-08");
    await addPlan(GYM_ON_TUESDAY);
    await addPlan(PLANTS_ON_TUESDAY);

    const today = await planDay();
    expect(today).toMatchObject({
      date: "2026-12-08",
      today: "2026-12-08",
      hasPlans: true,
    });
    expect(
      today.items.map((item) => [item.title, item.state, item.onAnyDay]),
    ).toEqual([
      ["Gym", "planned", false],
      ["Water the plants", "planned", false],
    ]);
    expect(
      today.periods.map((period) => [
        period.title,
        period.from,
        period.to,
        period.standing,
        period.toActOn?.dueOn,
      ]),
    ).toEqual([
      ["Tidy the room", "2026-12-07", "2026-12-13", "open", "2026-12-07"],
    ]);

    const tomorrow = await planDay("2026-12-09");
    expect(tomorrow.items).toEqual([]);
    expect(tomorrow.periods).toEqual(today.periods);
    expect(tomorrow.next).toMatchObject({ title: "Gym", dueOn: "2026-12-15" });
  });

  it("shows the time a period missed on the last day of that period", async () => {
    await addPlan(TIDY);
    moveTo("2026-12-08");

    const lastDay = await planDay("2026-12-06");

    expect(
      lastDay.items.map((item) => [
        item.title,
        item.state,
        item.shownOn,
        item.onAnyDay,
        item.actions,
      ]),
    ).toEqual([
      ["Tidy the room", "missed", "2026-12-06", true, ["done", "decline"]],
    ]);
    expect(lastDay.periods).toMatchObject([
      {
        from: "2026-12-01",
        to: "2026-12-06",
        target: 1,
        amount: 0,
        missed: 1,
        standing: "missed",
        toActOn: null,
      },
    ]);
    expect((await planDay("2026-12-05")).items).toEqual([]);
  });
});

describe("a declined occurrence in the plans of a day", () => {
  it("shows a plan declined ahead of its day on the day it was declined, with Undo, and keeps it on its own date in the calendar", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    moveTo("2026-12-03");

    const declined = parseBody(
      await act(plants.id, "2026-12-08", { action: "decline" }),
      planOccurrenceResponseSchema,
    ).occurrence;
    expect(declined).toMatchObject({
      state: "declined",
      plannedOn: "2026-12-08",
      shownOn: "2026-12-08",
      declinedOn: "2026-12-03",
    });

    const today = await planDay();
    expect(
      today.items.map((item) => [
        item.title,
        item.state,
        item.declinedOn,
        item.actions,
      ]),
    ).toEqual([["Water the plants", "declined", "2026-12-03", ["reset"]]]);
    expect((await planDay("2026-12-08")).items).toEqual([]);
    expect(
      (await planOccurrencesBetween("2026-12-03", "2026-12-09")).map(
        (occurrence) => [occurrence.title, occurrence.startDate],
      ),
    ).toEqual([["Water the plants", "2026-12-08"]]);

    moveTo("2026-12-04");
    expect((await planDay()).items).toEqual([]);
    expect(
      (await planDay("2026-12-03")).items.map((item) => item.state),
    ).toEqual(["declined"]);
  });

  it("plans it again on its own day when the decline is undone", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    moveTo("2026-12-03");
    await act(plants.id, "2026-12-08", { action: "decline" });

    await act(plants.id, "2026-12-08", { action: "reset" });

    expect((await planDay()).items).toEqual([]);
    expect(
      (await planDay("2026-12-08")).items.map((item) => [
        item.state,
        item.declinedOn,
      ]),
    ).toEqual([["planned", null]]);
  });

  it("shows a plan declined on its own day on that day, as before", async () => {
    const gymPlan = await addPlan(GYM_ON_TUESDAY);

    await act(gymPlan.id, "2026-12-01", { action: "decline" });

    expect(
      (await planDay()).items.map((item) => [item.state, item.declinedOn]),
    ).toEqual([["declined", "2026-12-01"]]);
  });

  it("shows a declined time of a period on the day it was declined, in the day and in the calendar", async () => {
    const tidy = await addPlan(TIDY);
    moveTo("2026-12-03");

    const declined = parseBody(
      await act(tidy.id, "2026-12-01", { action: "decline" }),
      planOccurrenceResponseSchema,
    ).occurrence;
    expect(declined).toMatchObject({
      state: "declined",
      declinedOn: "2026-12-03",
      shownOn: "2026-12-03",
      onAnyDay: true,
      actions: ["done", "reset"],
    });

    const today = await planDay();
    expect(today.items.map((item) => [item.title, item.state])).toEqual([
      ["Tidy the room", "declined"],
    ]);
    expect(today.periods).toMatchObject([
      { declined: 1, standing: "declined", toActOn: null },
    ]);
    expect(
      (await planOccurrencesBetween("2026-12-01", "2026-12-06")).map(
        (occurrence) => [occurrence.title, occurrence.startDate],
      ),
    ).toEqual([["Tidy the room", "2026-12-03"]]);

    await act(tidy.id, "2026-12-01", { action: "reset" });
    expect((await planDay()).items).toEqual([]);
    expect((await planDay()).periods).toMatchObject([
      { declined: 0, standing: "open", toActOn: { dueOn: "2026-12-01" } },
    ]);
  });
});

describe("GET /api/plans/statistics", () => {
  it("gives the rates, the weekdays and the weeks of the last 12 weeks", async () => {
    const plan = await addPlan(GYM_ON_TUESDAY);
    await gymSessionToday();
    moveTo("2026-12-10");

    const body = parseBody(
      await request(api.server).get("/api/plans/statistics").expect(200),
      planStatisticsResponseSchema,
    );

    expect(body).toMatchObject({
      today: "2026-12-10",
      weeks: 12,
      from: "2026-09-21",
      to: "2026-12-10",
      overall: {
        counts: { done: 1, declined: 0, missed: 1, postponed: 0 },
        rates: { success: 0.5, declined: 0, missed: 0.5 },
        bestStreak: 1,
        bestWeekday: 2,
      },
    });
    expect(body.overall.weeks).toHaveLength(12);
    expect(body.overall.weekdays[1]).toEqual({
      weekday: 2,
      done: 1,
      settled: 2,
    });
    expect(body.plans).toMatchObject([
      { id: plan.id, name: "Gym", streak: { current: 0, best: 1 } },
    ]);
    await request(api.server).get("/api/plans/statistics?weeks=5").expect(400);
  });

  it("gives the periods of a frequency with its rhythm", async () => {
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
    moveTo("2026-12-16");

    const body = parseBody(
      await request(api.server).get("/api/plans/statistics").expect(200),
      planStatisticsResponseSchema,
    );

    expect(body.overall.counts).toEqual({
      done: 1,
      declined: 0,
      missed: 1,
      postponed: 0,
    });
    expect(body.plans).toMatchObject([
      {
        id: tidy.id,
        rhythm: {
          kind: "frequency",
          period: "week",
          everyWeeks: 1,
          unit: "times",
          amount: 1,
        },
        periods: [
          {
            periodStart: "2026-12-01",
            periodEnd: "2026-12-06",
            amount: 1,
            target: 1,
            state: "done",
          },
          {
            periodStart: "2026-12-07",
            periodEnd: "2026-12-13",
            amount: 0,
            target: 1,
            state: "missed",
          },
          {
            periodStart: "2026-12-14",
            periodEnd: "2026-12-20",
            amount: 0,
            target: 1,
            state: "planned",
          },
        ],
      },
    ]);
  });
});

describe("home upkeep in GET /api/score", () => {
  it("is 0 and not tracked with a home plan that has nothing settled yet", async () => {
    await addPlan(TIDY);
    await addPlan(PLANTS_ON_TUESDAY);

    expect(await homeUpkeep()).toEqual({
      key: "homeUpkeep",
      points: 0,
      maximum: 65,
      inputs: { done: 0, declined: 0, missed: 0, tracked: false },
    });
  });

  it("is full once the task is done, loses everything for a miss and half for a decline", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    await done(plants.id, "2026-12-01");
    expect((await homeUpkeep())?.points).toBe(65);

    moveTo("2026-12-15");
    expect(await homeUpkeep()).toMatchObject({
      points: 33,
      inputs: { done: 1, declined: 0, missed: 1, tracked: true },
    });

    await act(plants.id, "2026-12-08", { action: "decline" });
    expect(await homeUpkeep()).toMatchObject({
      points: 49,
      inputs: { done: 1, declined: 1, missed: 0, tracked: true },
    });
  });

  it("counts each time of a home frequency, done or missed", async () => {
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
    expect(await homeUpkeep()).toMatchObject({
      points: 65,
      inputs: { done: 1, declined: 0, missed: 0, tracked: true },
    });

    moveTo("2026-12-15");
    expect(await homeUpkeep()).toMatchObject({
      points: 33,
      inputs: { done: 1, declined: 0, missed: 1, tracked: true },
    });
  });

  it("does not change because a gym plan or a plan of the category other exists", async () => {
    await addPlan(GYM_ON_TUESDAY);
    await addPlan({ ...PLANTS_ON_TUESDAY, category: "other" });
    moveTo("2026-12-10");

    expect((await homeUpkeep())?.inputs).toMatchObject({ tracked: false });
  });

  it("counts from the tracking start date after a fresh start", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    await done(plants.id, "2026-12-01");
    moveTo("2026-12-03");
    freshStart.start = {
      startDate: day("2026-12-03"),
      resetAt: clock.now(),
      milestonesFrom: day("2026-12-03"),
    };

    expect((await homeUpkeep())?.inputs).toMatchObject({ tracked: false });
  });
});

describe("coins of the plans", () => {
  it("are granted once per occurrence, also after it is corrected and done again", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    await done(plants.id, "2026-12-01");
    expect(await coinEntries()).toMatchObject([
      { kind: "plan-occurrence", amount: 5, label: "Water the plants" },
    ]);

    await act(plants.id, "2026-12-01", { action: "reset" });
    await done(plants.id, "2026-12-01");

    expect(await coinEntries()).toHaveLength(1);
  });

  it("give 5 coins for each time of a frequency that is done", async () => {
    const stretching = await addPlan(STRETCHING);
    await done(stretching.id, "2026-12-01");
    await done(stretching.id, "2026-12-02", "2026-12-01");

    expect(await coinEntries()).toMatchObject([
      { kind: "plan-occurrence", amount: 5, label: "Stretching" },
      { kind: "plan-occurrence", amount: 5, label: "Stretching" },
    ]);
  });

  it("give 15 coins for a weekly amount reached", async () => {
    await addPlan({
      category: "running",
      name: "Kilometres",
      rhythm: times(4, { unit: "kilometres" }),
    });
    await garminRecords.upsertActivities(
      [testActivity(1, day("2026-12-01"), { distanceM: 5000 })],
      clock.now(),
    );
    await addPlan(TIDY);

    expect(
      (await coinEntries()).filter((entry) => entry.kind === "plan-period"),
    ).toMatchObject([
      {
        kind: "plan-period",
        amount: 15,
        label: "Kilometres",
        date: "2026-12-01",
      },
    ]);
    expect((await coinEntries()).map((entry) => entry.label)).toContain(
      "Period goals reached, 1 goal",
    );
  });

  it("are not granted for what was done before the day the milestones count from", async () => {
    const plants = await addPlan(PLANTS_ON_TUESDAY);
    freshStart.start = {
      startDate: day("2026-12-01"),
      resetAt: clock.now(),
      milestonesFrom: day("2026-12-02"),
    };

    await done(plants.id, "2026-12-01");

    expect(await coinEntries()).toEqual([]);
  });
});
