import {
  alcoholFreeStretchResponseSchema,
  apiErrorResponseSchema,
  freshStartResponseSchema,
  operationSchema,
  systemStatusResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeFreshStartRepository } from "../../../test/fake-fresh-start-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeUpdaterClient, operation } from "../../../test/fake-updates.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";

const NOW = new Date("2026-11-27T21:10:04.000Z");
const PASSWORD = "correct horse battery";
const RESET = {
  categories: ["drinks", "outings", "gym", "daily", "milestones"],
  todayWeightKg: 99.4,
  confirmation: "RESET",
  password: PASSWORD,
};

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

async function started(
  options: { configured?: boolean; passwordSet?: boolean } = {},
) {
  const updater = new FakeUpdaterClient(options.configured ?? true);
  const freshStart = new FakeFreshStartRepository();
  const clock = new FixedClock(NOW);
  freshStart.weights = [
    { date: unsafeCalendarDate(2026, 11, 20), weightKg: 101 },
  ];
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
    updates: { updater },
    freshStart,
  });
  if (options.passwordSet !== false) {
    await request(api.server)
      .put("/api/files-lock/password")
      .send({ currentPassword: null, newPassword: PASSWORD })
      .expect(200);
  }
  return { updater, freshStart, clock, server: api.server };
}

function errorOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error;
}

describe("GET /api/fresh-start", () => {
  it("describes an installation that never reset", async () => {
    const { server } = await started();

    const response = await request(server)
      .get("/api/fresh-start")
      .expect(200)
      .expect("Cache-Control", "no-store");

    expect(parseBody(response, freshStartResponseSchema)).toEqual({
      today: "2026-11-27",
      available: true,
      unavailableReason: null,
      trackingStartDate: null,
      categoryStarts: {
        drinks: null,
        outings: null,
        gym: null,
        daily: null,
        milestones: null,
        plans: null,
      },
      lastWeight: { date: "2026-11-20", weightKg: 101 },
      todayWeightKg: null,
      missingWeightDays: 6,
      lastReset: null,
      scoreBuildUp: null,
    });
  });

  it("says a fresh start needs the updater when LifeOS runs without it", async () => {
    const { server } = await started({ configured: false });

    const answer = parseBody(
      await request(server).get("/api/fresh-start").expect(200),
      freshStartResponseSchema,
    );

    expect(answer.available).toBe(false);
    expect(answer.unavailableReason).toContain("needs the updater");
  });
});

describe("POST /api/fresh-start/reset", () => {
  it("takes the backup, resets and answers the new state", async () => {
    const { server, updater, freshStart } = await started();

    const answer = parseBody(
      await request(server)
        .post("/api/fresh-start/reset")
        .send(RESET)
        .expect(200),
      freshStartResponseSchema,
    );

    expect(updater.preResetBackups).toHaveLength(1);
    expect(freshStart.plans).toHaveLength(1);
    expect(answer).toMatchObject({
      trackingStartDate: "2026-11-27",
      categoryStarts: { drinks: "2026-11-27", milestones: "2026-11-27" },
      todayWeightKg: 99.4,
      missingWeightDays: 6,
      scoreBuildUp: { day: 1, days: 30 },
      lastReset: {
        performedAt: "2026-11-27T21:10:04.000Z",
        startDate: "2026-11-27",
        categories: RESET.categories,
        backup: {
          name: "lifeos-2026-11-27T21-10-00Z-pre-reset",
          createdAt: "2026-11-27T21:10:00.000Z",
        },
        todayWeightKg: 99.4,
        estimatedDays: 6,
        undo: {
          state: "available",
          until: "2026-12-04T21:10:04.000Z",
          reason: null,
        },
      },
    });
  });

  it.each([
    ["without the typed word", { ...RESET, confirmation: undefined }],
    ["with the word in lower case", { ...RESET, confirmation: "reset" }],
    ["with an unknown category", { ...RESET, categories: ["weight"] }],
    ["with a weight out of range", { ...RESET, todayWeightKg: 5 }],
    ["with a backup name", { ...RESET, backup: "lifeos-x" }],
    ["without a password", { ...RESET, password: undefined }],
  ])("is refused %s, and nothing happens", async (_title, body) => {
    const { server, updater, freshStart } = await started();

    const response = await request(server)
      .post("/api/fresh-start/reset")
      .send(body)
      .expect(400);

    expect(errorOf(response).code).toBe("validation_failed");
    expect(updater.preResetBackups).toEqual([]);
    expect(freshStart.plans).toEqual([]);
  });

  it("is refused with a wrong Files password, before any backup", async () => {
    const { server, updater, freshStart } = await started();

    const response = await request(server)
      .post("/api/fresh-start/reset")
      .send({ ...RESET, password: "not the password" })
      .expect(401);

    expect(errorOf(response).code).toBe("wrong_password");
    expect(updater.preResetBackups).toEqual([]);
    expect(freshStart.plans).toEqual([]);
  });

  it("is refused while no Files password is set", async () => {
    const { server } = await started({ passwordSet: false });

    const response = await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(409);

    expect(errorOf(response).code).toBe("password_not_set");
  });

  it("is refused without an updater, with a clear message", async () => {
    const { server, freshStart } = await started({ configured: false });

    const response = await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(503);

    expect(errorOf(response)).toMatchObject({
      code: "updater_unavailable",
      message:
        "A fresh start needs the updater, which takes the backup first. This LifeOS runs without it, so nothing was reset.",
    });
    expect(freshStart.plans).toEqual([]);
  });

  it("is refused during an update", async () => {
    const { server, updater, freshStart } = await started();
    updater.running = operation({ state: "running", finishedAt: null });

    const response = await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(409);

    expect(errorOf(response).code).toBe("update_in_progress");
    expect(freshStart.plans).toEqual([]);
  });

  it("makes the alcohol-free timer count from the fresh start", async () => {
    const { server } = await started();
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);

    const stretch = parseBody(
      await request(server).get("/api/alcohol-free-stretch").expect(200),
      alcoholFreeStretchResponseSchema,
    );

    expect(stretch).toEqual({
      state: "counting",
      currentStretchStart: "2026-11-27T21:10:04.000Z",
      countedFrom: "fresh_start",
      lastDrinkDay: null,
      longestStretch: { start: "2026-11-27T21:10:04.000Z", end: null },
    });
  });

  it("appears in System status with whether it can still be undone", async () => {
    const { server, clock } = await started();
    const before = parseBody(
      await request(server).get("/api/system-status").expect(200),
      systemStatusResponseSchema,
    );
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);

    const after = parseBody(
      await request(server).get("/api/system-status").expect(200),
      systemStatusResponseSchema,
    );
    clock.moveTo(new Date("2026-12-06T08:00:00.000Z"));
    const later = parseBody(
      await request(server).get("/api/system-status").expect(200),
      systemStatusResponseSchema,
    );

    expect(before.freshStart).toEqual({ state: "ok", last: null });
    expect(after.freshStart.last).toMatchObject({
      startDate: "2026-11-27",
      undo: { state: "available", until: "2026-12-04T21:10:04.000Z" },
    });
    expect(later.freshStart.last?.undo.state).toBe("expired");
  });
});

describe("POST /api/fresh-start/undo", () => {
  it("starts the restore by the updater and answers its operation", async () => {
    const { server, updater } = await started();
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);

    const response = await request(server)
      .post("/api/fresh-start/undo")
      .send({ password: PASSWORD })
      .expect(202);

    expect(parseBody(response, operationSchema)).toMatchObject({
      direction: "restore",
      state: "running",
      restored: { name: "lifeos-2026-11-27T21-10-00Z-pre-reset" },
    });
    expect(updater.undoStarted).toBe(1);
  });

  it.each([
    ["a backup name", { password: PASSWORD, backup: "lifeos-x-pre-reset" }],
    ["a database", { password: PASSWORD, database: "lifeos" }],
    ["no password", {}],
  ])("is refused with %s in the request", async (_title, body) => {
    const { server, updater } = await started();
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);

    const response = await request(server)
      .post("/api/fresh-start/undo")
      .send(body)
      .expect(400);

    expect(errorOf(response).code).toBe("validation_failed");
    expect(updater.undoStarted).toBe(0);
  });

  it("is refused without the Files password", async () => {
    const { server, updater } = await started();
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);

    const response = await request(server)
      .post("/api/fresh-start/undo")
      .send({ password: "not the password" })
      .expect(401);

    expect(errorOf(response).code).toBe("wrong_password");
    expect(updater.undoStarted).toBe(0);
  });

  it("is refused after seven days", async () => {
    const { server, updater, clock } = await started();
    await request(server)
      .post("/api/fresh-start/reset")
      .send(RESET)
      .expect(200);
    clock.moveTo(new Date("2026-12-04T21:10:05.000Z"));

    const response = await request(server)
      .post("/api/fresh-start/undo")
      .send({ password: PASSWORD })
      .expect(409);

    expect(errorOf(response)).toMatchObject({
      code: "reset_refused",
      message: "A reset can be undone for 7 days. That time has passed.",
    });
    expect(updater.undoStarted).toBe(0);
  });

  it("is refused when LifeOS never reset", async () => {
    const { server } = await started();

    const response = await request(server)
      .post("/api/fresh-start/undo")
      .send({ password: PASSWORD })
      .expect(409);

    expect(errorOf(response).code).toBe("reset_refused");
  });
});
