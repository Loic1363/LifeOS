import {
  apiErrorResponseSchema,
  coinsResponseSchema,
  occurrencesResponseSchema,
  planDayResponseSchema,
  planOccurrenceResponseSchema,
  planPresetsResponseSchema,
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
import { FakePlanRepository } from "../../../test/fake-plan-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity } from "../../../test/garmin-records.js";
import { day } from "../../../test/plan-samples.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const NOON = "T11:00:00Z";

const TIDY = {
  category: "home",
  name: "Tidy the room",
  rhythm: { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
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

let clock: FixedClock;
let plans: FakePlanRepository;
let gym: FakeGymRepository;
let garminRecords: FakeGarminRecordRepository;
let calendars: FakeCalendarRepository;
let freshStart: FakeFreshStartRepository;
let api: TestApi;

beforeEach(async () => {
  clock = new FixedClock(new Date(`2026-12-01${NOON}`));
  plans = new FakePlanRepository();
  gym = new FakeGymRepository();
  garminRecords = new FakeGarminRecordRepository();
  freshStart = new FakeFreshStartRepository();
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

async function planOccurrencesBetween(from: string, to: string) {
  const body = parseBody(
    await request(api.server)
      .get(`/api/calendar/occurrences?from=${from}&to=${to}`)
      .expect(200),
    occurrencesResponseSchema,
  );
  return body.occurrences.filter((occurrence) => occurrence.kind === "plan");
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

describe("GET /api/plans/presets", () => {
  it("offers the four home tasks with their rhythms", async () => {
    const body = parseBody(
      await request(api.server).get("/api/plans/presets").expect(200),
      planPresetsResponseSchema,
    );

    expect(body.presets.map((preset) => [preset.name, preset.rhythm])).toEqual([
      [
        "Tidy the room",
        { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
      ],
      [
        "Vacuum",
        { kind: "interval", every: 17, unit: "days", toleranceDays: 3 },
      ],
      [
        "Clean",
        { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
      ],
      [
        "Change the sheets",
        { kind: "monthly", dayOfMonth: 1, toleranceDays: 3 },
      ],
    ]);
  });
});

describe("POST and PUT /api/plans", () => {
  it("adds a plan and lists it with its next occurrence, its actions and its streak", async () => {
    const plan = await addPlan(TIDY);

    expect(plan).toMatchObject({
      id: 1,
      category: "home",
      name: "Tidy the room",
      link: null,
      linkName: null,
      status: "active",
      activeFrom: "2026-12-01",
      streak: { current: 0, best: 0 },
      recent: [],
      next: {
        state: "planned",
        dueOn: "2026-12-01",
        plannedOn: "2026-12-01",
        windowEnd: "2026-12-04",
        actions: ["done", "decline", "postpone"],
        doneWithin: { from: "2026-12-01", to: "2026-12-01" },
        postponeWithin: { from: "2026-12-01", to: "2026-12-10" },
      },
    });
    expect((await listPlans()).plans).toEqual([plan]);
  });

  it("refuses a shape its category cannot take, an unknown field and a start in the past", async () => {
    const send = (body: Record<string, unknown>) =>
      request(api.server).post("/api/plans").send(body).expect(400);

    expect(
      pathsOf(
        await send({
          ...TIDY,
          rhythm: { kind: "goal", period: "week", unit: "pages", amount: 100 },
        }),
      ),
    ).toEqual(["rhythm.kind"]);
    expect(pathsOf(await send({ ...TIDY, colour: "blue" }))).toEqual([""]);
    expect(pathsOf(await send({ ...TIDY, startsOn: "2026-11-30" }))).toEqual([
      "startsOn",
    ]);
    expect(
      pathsOf(await send({ ...TIDY, rhythm: { ...TIDY.rhythm, every: 1 } })),
    ).toEqual(["rhythm.every"]);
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

describe("PUT /api/plans/:id/occurrences/:dueOn", () => {
  it("marks an occurrence done, declines one and postpones one", async () => {
    const tidy = await addPlan(TIDY);
    const gymPlan = await addPlan(GYM_ON_TUESDAY);

    expect(await done(tidy.id, "2026-12-01")).toMatchObject({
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

  it("offers Done for a flexible task from the first day of its tolerance", async () => {
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
    moveTo("2026-12-07");

    expect((await listPlans()).plans[0]?.next).toMatchObject({
      dueOn: "2026-12-11",
      actions: ["decline", "postpone"],
      doneWithin: null,
    });

    moveTo("2026-12-08");
    expect((await listPlans()).plans[0]?.next).toMatchObject({
      dueOn: "2026-12-11",
      actions: ["done", "decline", "postpone"],
      doneWithin: { from: "2026-12-08", to: "2026-12-08" },
    });
    expect(await done(tidy.id, "2026-12-11")).toMatchObject({
      state: "done",
      doneOn: "2026-12-08",
    });
  });

  it("refuses an action the occurrence cannot take, a bad date and an unknown plan", async () => {
    const tidy = await addPlan(TIDY);

    expect(
      pathsOf(await act(tidy.id, "2026-12-11", { action: "done" }, 400)),
    ).toEqual(["action"]);
    expect(
      pathsOf(
        await act(
          tidy.id,
          "2026-12-01",
          { action: "done", doneOn: "2026-12-02" },
          400,
        ),
      ),
    ).toEqual(["doneOn"]);
    expect(
      pathsOf(await act(tidy.id, "2026-12-01", { action: "archive" }, 400)),
    ).toEqual(["action"]);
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
  it("shows the occurrences of the range with their state and their actions", async () => {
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
        occurrence.startDate,
        occurrence.startTime,
        occurrence.endTime,
        occurrence.plan?.state,
      ]),
    ).toEqual([
      [
        "plan-1@2026-12-01",
        "plans",
        "2026-12-03",
        "19:00",
        "20:00",
        "postponed",
      ],
      [
        "plan-1@2026-12-08",
        "plans",
        "2026-12-08",
        "19:00",
        "20:00",
        "declined",
      ],
      ["plan-1@2026-12-15", "plans", "2026-12-15", "19:00", "20:00", "planned"],
    ]);
    expect(occurrences[0]?.plan).toMatchObject({
      category: "gym",
      postponedFrom: "2026-12-01",
      actions: ["done", "decline", "postpone", "reset"],
    });
  });

  it("is a source each calendar can switch off, and leaves out an archived plan", async () => {
    const plan = await addPlan(TIDY);
    expect(
      await planOccurrencesBetween("2026-12-01", "2026-12-01"),
    ).toHaveLength(1);

    const [calendar] = await calendars.list();
    if (calendar === undefined) {
      throw new Error("The test calendar is missing");
    }
    await request(api.server)
      .put(`/api/calendar/calendars/${String(calendar.id)}`)
      .send({
        name: calendar.name,
        color: calendar.color,
        sources: { ...calendar.sources, plans: false },
      })
      .expect(200);
    expect(await planOccurrencesBetween("2026-12-01", "2026-12-01")).toEqual(
      [],
    );

    await request(api.server)
      .put(`/api/calendar/calendars/${String(calendar.id)}`)
      .send({
        name: calendar.name,
        color: calendar.color,
        sources: { ...calendar.sources, plans: true },
      })
      .expect(200);
    await request(api.server)
      .put(`/api/plans/${String(plan.id)}/status`)
      .send({ status: "archived" })
      .expect(200);
    expect(await planOccurrencesBetween("2026-12-01", "2026-12-31")).toEqual(
      [],
    );
  });

  it("shows a missed occurrence, and a period goal on the last day of its period with its progress", async () => {
    await addPlan(GYM_ON_TUESDAY);
    await addPlan({
      category: "running",
      name: "Runs",
      rhythm: { kind: "goal", period: "week", unit: "runs", amount: 2 },
    });
    await garminRecords.upsertActivities(
      [testActivity(1, day("2026-12-01"), { distanceM: 5000 })],
      clock.now(),
    );
    moveTo("2026-12-03");

    const occurrences = await planOccurrencesBetween(
      "2026-12-01",
      "2026-12-06",
    );

    expect(
      occurrences.map((occurrence) => [
        occurrence.title,
        occurrence.startDate,
        occurrence.allDay,
        occurrence.plan?.state,
        occurrence.plan?.goal,
      ]),
    ).toEqual([
      ["Gym", "2026-12-01", false, "missed", null],
      [
        "Runs",
        "2026-12-06",
        true,
        "planned",
        { period: "week", unit: "runs", target: 2, amount: 1, percent: 50 },
      ],
    ]);
  });
});

describe("GET /api/plans/day", () => {
  it("lists what is overdue, then what is planned today, and what comes next otherwise", async () => {
    await addPlan(TIDY);
    moveTo("2026-12-08");
    await addPlan(GYM_ON_TUESDAY);

    const today = parseBody(
      await request(api.server).get("/api/plans/day").expect(200),
      planDayResponseSchema,
    );
    expect(today).toMatchObject({
      date: "2026-12-08",
      today: "2026-12-08",
      hasPlans: true,
    });
    expect(
      today.items.map((item) => [item.title, item.state, item.overdueSince]),
    ).toEqual([
      ["Tidy the room", "planned", "2026-12-05"],
      ["Gym", "planned", null],
    ]);

    const tomorrow = parseBody(
      await request(api.server)
        .get("/api/plans/day?date=2026-12-09")
        .expect(200),
      planDayResponseSchema,
    );
    expect(tomorrow.items).toEqual([]);
  });
});

describe("a declined occurrence in the plans of a day", () => {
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

  it("shows an overdue plan on the day it was declined, with Undo, and keeps it on its own date in the calendar", async () => {
    const tidy = await addPlan(TIDY);
    moveTo("2026-12-08");
    const [overdue] = (await planDay()).items;
    expect(overdue).toMatchObject({
      title: "Tidy the room",
      state: "planned",
      dueOn: "2026-12-11",
      overdueSince: "2026-12-05",
    });

    const declined = parseBody(
      await act(tidy.id, "2026-12-11", { action: "decline" }),
      planOccurrenceResponseSchema,
    ).occurrence;
    expect(declined).toMatchObject({
      state: "declined",
      plannedOn: "2026-12-11",
      shownOn: "2026-12-11",
      declinedOn: "2026-12-08",
    });

    const today = await planDay();
    expect(
      today.items.map((item) => [
        item.title,
        item.state,
        item.declinedOn,
        item.overdueSince,
        item.actions,
      ]),
    ).toEqual([
      ["Tidy the room", "declined", "2026-12-08", null, ["done", "reset"]],
    ]);
    expect((await planDay("2026-12-11")).items).toEqual([]);
    expect(
      (await planOccurrencesBetween("2026-12-08", "2026-12-12")).map(
        (occurrence) => [occurrence.title, occurrence.startDate],
      ),
    ).toEqual([["Tidy the room", "2026-12-11"]]);

    moveTo("2026-12-09");
    expect((await planDay()).items).toEqual([]);
    expect(
      (await planDay("2026-12-08")).items.map((item) => item.state),
    ).toEqual(["declined"]);
  });

  it("puts the plan back among what is overdue when the decline is undone", async () => {
    const tidy = await addPlan(TIDY);
    moveTo("2026-12-08");
    await act(tidy.id, "2026-12-11", { action: "decline" });

    await act(tidy.id, "2026-12-11", { action: "reset" });

    expect(
      (await planDay()).items.map((item) => [
        item.state,
        item.declinedOn,
        item.overdueSince,
      ]),
    ).toEqual([["planned", null, "2026-12-05"]]);
  });

  it("shows a plan declined on its own day on that day, as before", async () => {
    const gymPlan = await addPlan(GYM_ON_TUESDAY);

    await act(gymPlan.id, "2026-12-01", { action: "decline" });

    expect(
      (await planDay()).items.map((item) => [item.state, item.declinedOn]),
    ).toEqual([["declined", "2026-12-01"]]);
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
});

describe("home upkeep in GET /api/score", () => {
  it("is 0 and not tracked with a home plan that has nothing settled yet", async () => {
    await addPlan(TIDY);

    expect(await homeUpkeep()).toEqual({
      key: "homeUpkeep",
      points: 0,
      maximum: 65,
      inputs: { done: 0, declined: 0, missed: 0, tracked: false },
    });
  });

  it("is full once the task is done, loses everything for a miss and half for a decline", async () => {
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
    expect((await homeUpkeep())?.points).toBe(65);

    moveTo("2026-12-15");
    expect(await homeUpkeep()).toMatchObject({
      points: 33,
      inputs: { done: 1, declined: 0, missed: 1, tracked: true },
    });

    await act(tidy.id, "2026-12-11", { action: "decline" });
    expect(await homeUpkeep()).toMatchObject({
      points: 49,
      inputs: { done: 1, declined: 1, missed: 0, tracked: true },
    });
  });

  it("does not change because a gym plan exists", async () => {
    await addPlan(GYM_ON_TUESDAY);
    moveTo("2026-12-10");

    expect((await homeUpkeep())?.inputs).toMatchObject({ tracked: false });
  });

  it("counts from the tracking start date after a fresh start", async () => {
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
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
    const tidy = await addPlan(TIDY);
    await done(tidy.id, "2026-12-01");
    expect(await coinEntries()).toMatchObject([
      { kind: "plan-occurrence", amount: 5, label: "Tidy the room" },
    ]);

    await act(tidy.id, "2026-12-01", { action: "reset" });
    await done(tidy.id, "2026-12-01");

    expect(await coinEntries()).toHaveLength(1);
  });

  it("give 15 coins for a weekly goal reached", async () => {
    await addPlan({
      category: "running",
      name: "Runs",
      rhythm: { kind: "goal", period: "week", unit: "runs", amount: 1 },
    });
    await garminRecords.upsertActivities(
      [testActivity(1, day("2026-12-01"), { distanceM: 5000 })],
      clock.now(),
    );
    await addPlan(TIDY);

    expect(
      (await coinEntries()).filter((entry) => entry.kind === "plan-period"),
    ).toMatchObject([
      { kind: "plan-period", amount: 15, label: "Runs", date: "2026-12-01" },
    ]);
    expect((await coinEntries()).map((entry) => entry.label)).toContain(
      "Period goals reached, 1 goal",
    );
  });

  it("are not granted for what was done before the day the milestones count from", async () => {
    const tidy = await addPlan(TIDY);
    freshStart.start = {
      startDate: day("2026-12-01"),
      resetAt: clock.now(),
      milestonesFrom: day("2026-12-02"),
    };

    await done(tidy.id, "2026-12-01");

    expect(await coinEntries()).toEqual([]);
  });
});
