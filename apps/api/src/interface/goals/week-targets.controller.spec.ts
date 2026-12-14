import {
  apiErrorResponseSchema,
  weeklyTargetsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import {
  type FakeLearningStore,
  createFakeLearningStore,
} from "../../../test/fake-learning-repositories.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity } from "../../../test/garmin-records.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import { EMPTY_GOALS } from "../../domain/goals/goals.js";

const NOON_ON_THURSDAY = new Date("2026-12-10T12:00:00Z");
const MONDAY = unsafeCalendarDate(2026, 12, 7);
const TUESDAY = unsafeCalendarDate(2026, 12, 8);
const THURSDAY = unsafeCalendarDate(2026, 12, 10);
const EIGHTY_MINUTES = 4800;

let dayLogs: FakeDayLogRepository;
let goals: FakeGoalsRepository;
let garminRecords: FakeGarminRecordRepository;
let learning: FakeLearningStore;
let api: TestApi;

beforeEach(async () => {
  dayLogs = new FakeDayLogRepository([
    {
      ...emptyDayLog(MONDAY),
      drinks: [{ type: "water", sizeMl: 500, quantity: 2, abvPercent: null }],
    },
    {
      ...emptyDayLog(TUESDAY),
      drinks: [{ type: "beer", sizeMl: 500, quantity: 2, abvPercent: 5 }],
    },
    {
      ...emptyDayLog(THURSDAY),
      drinks: [{ type: "coffee", sizeMl: 150, quantity: 1, abvPercent: null }],
    },
  ]);
  goals = new FakeGoalsRepository({
    ...EMPTY_GOALS,
    weeklyRunningKm: 15,
    weeklyDrinkLimit: 4,
  });
  garminRecords = new FakeGarminRecordRepository({
    activities: [
      testActivity(1, TUESDAY, { distanceM: 6400 }),
      testActivity(2, THURSDAY, { distanceM: 5000 }),
    ],
  });
  learning = createFakeLearningStore();
  await learning.videos.add({
    youtubeId: "weekVideo01",
    title: "A long talk",
    channel: "A channel",
    channelId: null,
    durationSeconds: EIGHTY_MINUTES,
    thumbnailUrl: "https://i.ytimg.com/vi/weekVideo01/hqdefault.jpg",
    day: TUESDAY,
  });
  api = await startTestApi({
    dayLogs,
    goals,
    garminRecords,
    learning,
    clock: new FixedClock(NOON_ON_THURSDAY),
  });
});

afterEach(async () => {
  await api.app.close();
});

function targetsOf(response: request.Response) {
  return parseBody(response, weeklyTargetsResponseSchema);
}

describe("GET /api/weeks/:isoWeek/targets", () => {
  it("measures the week in progress through today against the goals and their defaults", async () => {
    const response = await request(api.server).get(
      "/api/weeks/2026-W50/targets",
    );

    expect(response.status).toBe(200);
    expect(targetsOf(response)).toEqual({
      isoWeek: "2026-W50",
      from: "2026-12-07",
      to: "2026-12-13",
      through: "2026-12-10",
      targets: [
        { key: "gym", amount: 0, target: 3 },
        { key: "englishEpisodes", amount: 2, target: 5 },
        { key: "reading", amount: 0, target: 100 },
        { key: "alcoholFreeDays", amount: 2, target: 5 },
        { key: "running", amount: 11.4, target: 15 },
      ],
      drinks: { count: 2, limit: 4 },
    });
  });

  it("counts through the day it is given", async () => {
    const response = await request(api.server).get(
      "/api/weeks/2026-W50/targets?through=2026-12-07",
    );

    const answer = targetsOf(response);
    expect(answer.through).toBe("2026-12-07");
    expect(answer.targets.map((target) => target.amount)).toEqual([
      0, 0, 0, 1, 0,
    ]);
    expect(answer.drinks.count).toBe(0);
  });

  it("measures a complete week through its Sunday", async () => {
    const response = await request(api.server).get(
      "/api/weeks/2026-W49/targets?through=2026-12-01",
    );

    expect(targetsOf(response).through).toBe("2026-12-06");
  });

  it("refuses a week that starts after today", async () => {
    const response = await request(api.server).get(
      "/api/weeks/2026-W51/targets",
    );

    expect(response.status).toBe(400);
    expect(parseBody(response, apiErrorResponseSchema).error.issues).toEqual([
      { path: "isoWeek", message: "must not start in the future" },
    ]);
  });

  it.each([
    ["outside the week", "2026-12-14"],
    ["in the future", "2026-12-11"],
  ])("refuses a day to count through that is %s", async (_, through) => {
    const response = await request(api.server).get(
      `/api/weeks/2026-W50/targets?through=${through}`,
    );

    expect(response.status).toBe(400);
    expect(
      parseBody(response, apiErrorResponseSchema).error.issues.map(
        (issue) => issue.path,
      ),
    ).toEqual(["through"]);
  });

  it("refuses a malformed week", async () => {
    const response = await request(api.server).get(
      "/api/weeks/2026-50/targets",
    );

    expect(response.status).toBe(400);
  });
});
