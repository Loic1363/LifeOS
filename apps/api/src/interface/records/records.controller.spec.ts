import { recordsResponseSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import { testWorkout } from "../../../test/gym-records.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  addDays,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);
const NOON_ON_THE_THIRTEENTH = new Date("2026-11-13T12:00:00Z");

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

async function start(
  garminRecords = new FakeGarminRecordRepository(),
  gym = new FakeGymRepository(),
): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON_ON_THE_THIRTEENTH),
    garminRecords,
    gym,
  });
  return api;
}

async function records(testApi: TestApi) {
  return parseBody(
    await request(testApi.server)
      .get("/api/records")
      .expect(200)
      .expect("Content-Type", /json/),
    recordsResponseSchema,
  );
}

async function logMood(testApi: TestApi, date: string): Promise<void> {
  await request(testApi.server)
    .put(`/api/days/${date}`)
    .send({ mood: 4 })
    .expect(200);
}

describe("GET /api/records", () => {
  it("answers without any record while nothing is known", async () => {
    expect(await records(await start())).toEqual({
      longestRun: null,
      bestSleep: null,
      longestStreak: null,
      lowestWeight: null,
      mostSteps: null,
      bestRunningWeek: null,
      mostGymSessions: null,
    });
  });

  it("gives the longest run of the whole history, runs only", async () => {
    const testApi = await start(
      new FakeGarminRecordRepository({
        activities: [
          testActivity(1, unsafeCalendarDate(2024, 5, 4), {
            distanceM: 15012.345678,
          }),
          testActivity(2, addDays(TODAY, -3), { distanceM: 10000 }),
          testActivity(3, addDays(TODAY, -2), {
            typeKey: "cycling",
            distanceM: 60000,
          }),
        ],
      }),
    );

    expect((await records(testApi)).longestRun).toEqual({
      activityId: 1,
      date: "2024-05-04",
      distanceM: 15012.345678,
    });
  });

  it("gives the best sleep score of the 30 nights ending today, the most recent on a tie", async () => {
    const testApi = await start(
      new FakeGarminRecordRepository({
        sleeps: [
          testSleep(addDays(TODAY, -30), { score: 97 }),
          testSleep(addDays(TODAY, -29), { score: 88 }),
          testSleep(addDays(TODAY, -6), { score: 88 }),
          testSleep(TODAY, { score: 74 }),
        ],
      }),
    );

    expect((await records(testApi)).bestSleep).toEqual({
      date: "2026-11-07",
      score: 88,
    });
  });

  it("gives the longest streak of logged days", async () => {
    const testApi = await start();
    for (const date of [
      "2026-10-01",
      "2026-10-02",
      "2026-10-03",
      "2026-11-12",
      "2026-11-13",
    ]) {
      await logMood(testApi, date);
    }

    expect((await records(testApi)).longestStreak).toEqual({ days: 3 });
  });

  it("gives the lowest weight, the day with the most steps, the best running week and the week with the most gym sessions, each with its day", async () => {
    const gym = new FakeGymRepository();
    for (const day of [
      unsafeCalendarDate(2026, 10, 19),
      unsafeCalendarDate(2026, 10, 21),
      unsafeCalendarDate(2026, 10, 23),
      TODAY,
    ]) {
      await gym.addWorkout(testWorkout(day));
    }
    const testApi = await start(
      new FakeGarminRecordRepository({
        dailySummaries: [
          testDailySummary(addDays(TODAY, -100), { steps: 22014 }),
          testDailySummary(TODAY, { steps: 9000 }),
        ],
        activities: [
          testActivity(1, unsafeCalendarDate(2026, 11, 2), {
            distanceM: 7000,
          }),
          testActivity(2, unsafeCalendarDate(2026, 11, 5), {
            distanceM: 8123.456789,
          }),
          testActivity(3, unsafeCalendarDate(2026, 11, 10), {
            distanceM: 12000,
          }),
        ],
      }),
      gym,
    );
    for (const [date, weightKg] of [
      ["2026-11-01", 101.2],
      ["2026-11-08", 99.4],
      ["2026-11-13", 99.6],
    ] as const) {
      await request(testApi.server)
        .put(`/api/days/${date}`)
        .send({ weightKg })
        .expect(200);
    }

    const answer = await records(testApi);

    expect(answer.lowestWeight).toEqual({ date: "2026-11-08", weightKg: 99.4 });
    expect(answer.mostSteps).toEqual({ date: "2026-08-05", steps: 22014 });
    expect(answer.bestRunningWeek).toEqual({
      date: "2026-11-05",
      distanceM: 15123.5,
    });
    expect(answer.mostGymSessions).toEqual({
      date: "2026-10-23",
      sessions: 3,
    });
  });
});
