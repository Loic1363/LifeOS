import {
  apiErrorResponseSchema,
  areaInsightsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../../test/fake-gym-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import { PUSH_UP, repsSet } from "../../../test/gym-records.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  addDays,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const NOON_ON_MONDAY = new Date("2026-11-16T11:00:00Z");

let garminRecords: FakeGarminRecordRepository;
let gym: FakeGymRepository;
let api: TestApi;

beforeEach(async () => {
  garminRecords = new FakeGarminRecordRepository({
    sleeps: [85, ...Array.from({ length: 14 }, () => 60), 79].map(
      (score, index) => testSleep(addDays(MONDAY, index - 15), { score }),
    ),
    activities: Array.from({ length: 8 }, (_, index) =>
      testActivity(index + 1, addDays(MONDAY, (index - 8) * 7), {
        distanceM: index === 7 ? 24460 : 10000,
      }),
    ),
  });
  gym = new FakeGymRepository();
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON_ON_MONDAY),
    garminRecords,
    gym,
  });
});

afterEach(async () => {
  await api.app.close();
});

async function insights(path: string) {
  return parseBody(
    await request(api.server)
      .get(`/api/insights/${path}`)
      .expect(200)
      .expect("Content-Type", /json/),
    areaInsightsResponseSchema,
  );
}

async function refusal(path: string) {
  return parseBody(
    await request(api.server).get(`/api/insights/${path}`).expect(400),
    apiErrorResponseSchema,
  ).error;
}

describe("GET /api/insights/:area", () => {
  it("answers with the sentence of each chart of the area", async () => {
    expect(await insights("sleep")).toEqual({
      area: "sleep",
      date: "2026-11-16",
      charts: [
        {
          chart: "sleepScore",
          exerciseId: null,
          insight: {
            text: "79 last night, your best in 15 nights",
            parts: [
              { text: "79", figure: true },
              { text: " last night, your best in 15 nights", figure: false },
            ],
            tone: "good",
            rule: "record",
            period: { kind: "day", key: "2026-11-16" },
          },
        },
        {
          chart: "sleepStages",
          exerciseId: null,
          insight: {
            text: "In line with your 16-night average (7 h)",
            parts: [
              { text: "In line with your 16-night average (", figure: false },
              { text: "7 h", figure: true },
              { text: ")", figure: false },
            ],
            tone: "neutral",
            rule: "average",
            period: { kind: "day", key: "2026-11-16" },
          },
        },
      ],
    });
  });

  it("names the ISO week a weekly sentence is about", async () => {
    const { charts } = await insights("activity");

    expect(charts[0]).toMatchObject({
      chart: "runningDistance",
      insight: {
        text: "24.5 km last week, your best in 8 weeks",
        period: { kind: "week", key: "2026-W46" },
      },
    });
    expect(charts[1]).toEqual({
      chart: "steps",
      exerciseId: null,
      insight: null,
    });
  });

  it("answers for another day", async () => {
    const answer = await insights("sleep?date=2026-11-15");

    expect(answer.date).toBe("2026-11-15");
    expect(answer.charts[0]?.insight).toMatchObject({
      text: "In line with your 15-night average (62)",
      tone: "neutral",
      rule: "average",
      period: { kind: "day", key: "2026-11-15" },
    });
  });

  it("answers for every area that has charts", async () => {
    for (const area of ["body", "heart", "drinks", "gym"]) {
      expect((await insights(area)).area).toBe(area);
    }
  });

  it("names the exercise of each gym sentence", async () => {
    for (let week = 8; week >= 1; week -= 1) {
      await gym.addWorkout({
        day: addDays(MONDAY, -week * 7),
        routineId: null,
        startMinute: null,
        durationSeconds: null,
        notes: null,
        sets: [repsSet(PUSH_UP, 8)],
      });
    }

    expect((await insights("gym")).charts).toMatchObject([
      {
        chart: "gymVolume",
        exerciseId: PUSH_UP.id,
        insight: { text: "In line with your 8-week average (8 reps)" },
      },
    ]);
  });

  it("refuses an area without charts", async () => {
    for (const area of ["social", "learning", "today"]) {
      const error = await refusal(area);

      expect(error.code).toBe("validation_failed");
      expect(error.issues.map((issue) => issue.path)).toEqual(["area"]);
    }
  });

  it("refuses a malformed date, a future date and an unknown parameter", async () => {
    for (const query of ["date=16-11-2026", "date=2026-11-17", "days=30"]) {
      const error = await refusal(`sleep?${query}`);

      expect(error.code).toBe("validation_failed");
      expect(error.issues.length).toBeGreaterThan(0);
    }
  });
});
