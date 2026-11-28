import {
  apiErrorResponseSchema,
  weightPlanResponseSchema,
  weightsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";

const NOON_ON_THE_ELEVENTH = new Date("2026-11-11T12:00:00Z");

const PLAN_GOALS = {
  planStartDate: "2026-09-01",
  planStartWeightKg: 101,
  targetWeightKg: 80,
  targetWeightDate: "2026-10-13",
};

const EMPTY_JOURNEY = {
  startDate: null,
  startWeightKg: null,
  latestDate: null,
  latestWeightKg: null,
  targetWeightKg: null,
  progress: null,
};

let dayLogs: FakeDayLogRepository;
let goals: FakeGoalsRepository;
let clock: FixedClock;
let api: TestApi;

beforeEach(async () => {
  dayLogs = new FakeDayLogRepository();
  goals = new FakeGoalsRepository();
  clock = new FixedClock(NOON_ON_THE_ELEVENTH);
  api = await startTestApi({ dayLogs, goals, clock });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

async function logWeight(date: string, weightKg: number): Promise<void> {
  await request(api.server)
    .put(`/api/days/${date}`)
    .send({ weightKg })
    .expect(200);
}

async function setGoals(body: object): Promise<void> {
  await request(api.server).put("/api/goals").send(body).expect(200);
}

async function weightPlan() {
  return parseBody(
    await request(api.server)
      .get("/api/weight-plan")
      .expect(200)
      .expect("Content-Type", /json/),
    weightPlanResponseSchema,
  );
}

describe("GET /api/weights", () => {
  it("answers with every logged weight of the range, oldest first", async () => {
    await logWeight("2026-11-10", 82.1);
    await logWeight("2026-02-01", 111.5);
    await request(api.server)
      .put("/api/days/2026-06-15")
      .send({ mood: 4 })
      .expect(200);

    const response = await request(api.server)
      .get("/api/weights?from=2026-01-01&to=2026-11-11")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, weightsResponseSchema)).toEqual({
      weights: [
        { date: "2026-02-01", weightKg: 111.5, estimated: false },
        { date: "2026-11-10", weightKg: 82.1, estimated: false },
      ],
    });
  });

  it("includes both bounds and leaves out what is outside", async () => {
    await logWeight("2026-10-31", 84);
    await logWeight("2026-11-01", 83.5);
    await logWeight("2026-11-10", 82.1);
    await logWeight("2026-11-11", 82);

    const { weights } = parseBody(
      await request(api.server)
        .get("/api/weights?from=2026-11-01&to=2026-11-10")
        .expect(200),
      weightsResponseSchema,
    );

    expect(weights.map((weight) => weight.date)).toEqual([
      "2026-11-01",
      "2026-11-10",
    ]);
  });

  it("answers with an empty list when nothing was weighed", async () => {
    const response = await request(api.server)
      .get("/api/weights?from=2026-11-01&to=2026-11-11")
      .expect(200);

    expect(parseBody(response, weightsResponseSchema)).toEqual({ weights: [] });
  });

  it("accepts ten years and refuses one day more", async () => {
    await request(api.server)
      .get("/api/weights?from=2016-11-11&to=2026-11-11")
      .expect(200);
    const response = await request(api.server)
      .get("/api/weights?from=2016-11-10&to=2026-11-11")
      .expect(400);

    expect(issuesOf(response)).toEqual([
      { path: "to", message: "the range must cover at most 3653 days" },
    ]);
  });

  it("refuses a bound in the future, a missing bound and a reversed range", async () => {
    const future = await request(api.server)
      .get("/api/weights?from=2026-11-01&to=2026-11-12")
      .expect(400);
    const missing = await request(api.server)
      .get("/api/weights?from=2026-11-01")
      .expect(400);
    const reversed = await request(api.server)
      .get("/api/weights?from=2026-11-10&to=2026-11-01")
      .expect(400);

    expect(issuesOf(future)).toEqual([
      { path: "to", message: "must not be in the future" },
    ]);
    expect(issuesOf(missing).map((issue) => issue.path)).toEqual(["to"]);
    expect(issuesOf(reversed)).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
  });
});

describe("GET /api/weight-plan", () => {
  it("answers with nothing while no goal and no weight exist", async () => {
    expect(await weightPlan()).toEqual({
      plan: null,
      headline: null,
      points: [],
      journey: EMPTY_JOURNEY,
      status: null,
      corridorToday: null,
      trend: {
        position: null,
        kgPerWeek: null,
        projectedDate: null,
        daysFromTargetDate: null,
        points: [],
      },
      nextThreshold: null,
    });
  });

  it.each([
    "planStartDate",
    "planStartWeightKg",
    "targetWeightKg",
    "targetWeightDate",
  ])("has no corridor while %s is missing", async (field) => {
    await setGoals({ ...PLAN_GOALS, [field]: null });

    const body = await weightPlan();

    expect(body.plan).toBeNull();
    expect(body.points).toEqual([]);
    expect(body.status).toBeNull();
  });

  it("gives the corridor as weekly points from the start date to the target date", async () => {
    await setGoals(PLAN_GOALS);

    const body = await weightPlan();

    expect(body.plan).toEqual({
      startDate: "2026-09-01",
      startWeightKg: 101,
      targetDate: "2026-10-13",
      targetWeightKg: 80,
    });
    expect(body.points.map((point) => point.date)).toEqual([
      "2026-09-01",
      "2026-09-08",
      "2026-09-15",
      "2026-09-22",
      "2026-09-29",
      "2026-10-06",
      "2026-10-13",
    ]);
    expect(body.points[0]).toEqual({
      date: "2026-09-01",
      fastKg: 101,
      slowKg: 101,
      middleKg: 101,
    });
    expect(body.points[3]).toEqual({
      date: "2026-09-22",
      fastKg: 86.737,
      slowKg: 94.263,
      middleKg: 90.5,
    });
    expect(body.points.at(-1)).toEqual({
      date: "2026-10-13",
      fastKg: 80,
      slowKg: 80,
      middleKg: 80,
    });
  });

  it("starts the journey at the earliest logged weight", async () => {
    await setGoals({ targetWeightKg: 80 });
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-06-01", 108);
    await logWeight("2026-11-10", 103);

    const { journey } = await weightPlan();

    expect(journey).toMatchObject({
      startDate: "2026-02-01",
      startWeightKg: 111.5,
      latestDate: "2026-11-10",
      latestWeightKg: 103,
      targetWeightKg: 80,
    });
    expect(journey.progress).toBe(0.269841);
  });

  it("ends the journey at the last real weigh-in, not at a later estimate", async () => {
    await setGoals({ targetWeightKg: 80 });
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-11-05", 103);
    await dayLogs.save({
      ...emptyDayLog(unsafeCalendarDate(2026, 11, 9)),
      weightKg: 102.4,
      weightEstimated: true,
    });

    const { journey } = await weightPlan();

    expect(journey).toMatchObject({
      startDate: "2026-02-01",
      startWeightKg: 111.5,
      latestDate: "2026-11-05",
      latestWeightKg: 103,
    });
    expect(journey.progress).toBe(0.269841);
  });

  it("has a journey without progress while no target is set", async () => {
    await logWeight("2026-02-01", 111.5);

    const { journey } = await weightPlan();

    expect(journey).toEqual({
      startDate: "2026-02-01",
      startWeightKg: 111.5,
      latestDate: "2026-02-01",
      latestWeightKg: 111.5,
      targetWeightKg: null,
      progress: null,
    });
  });

  it("places the latest weight in the corridor and gives the pace needed", async () => {
    clock.moveTo(new Date("2026-09-29T12:00:00Z"));
    await setGoals(PLAN_GOALS);
    await logWeight("2026-09-22", 90);

    const { status } = await weightPlan();

    expect(status).toMatchObject({
      date: "2026-09-22",
      weightKg: 90,
      position: "inside",
    });
    expect(status?.fastKg).toBe(86.737);
    expect(status?.slowKg).toBe(94.263);
    expect(status?.requiredKgPerWeek).toBe(-5);
  });

  it.each([
    [85, "ahead"],
    [96, "behind"],
  ])("reports a weight of %f kg halfway as %s", async (weightKg, position) => {
    clock.moveTo(new Date("2026-09-22T12:00:00Z"));
    await setGoals(PLAN_GOALS);
    await logWeight("2026-09-22", weightKg);

    expect((await weightPlan()).status?.position).toBe(position);
  });

  it.each([
    [90, -0.5, "on_track", "positive"],
    [90, -0.1, "slowing_down", "neutral"],
    [96, -0.5, "catching_up", "neutral"],
    [96, -0.1, "behind_plan", "negative"],
    [85, -0.1, "faster_than_planned", "neutral"],
  ] as const)(
    "reads %f kg halfway, changing by %f kg a day, as %s (%s)",
    async (latestKg, kgPerDay, code, tone) => {
      clock.moveTo(new Date("2026-09-22T12:00:00Z"));
      await setGoals(PLAN_GOALS);
      for (let offset = -26; offset <= 0; offset += 2) {
        const day = new Date(Date.UTC(2026, 8, 22 + offset));
        await logWeight(
          day.toISOString().slice(0, 10),
          Math.round((latestKg + kgPerDay * offset) * 10) / 10,
        );
      }

      expect((await weightPlan()).headline).toEqual({ code, tone });
    },
  );

  it("lacks data for a headline while the plan has no trend", async () => {
    clock.moveTo(new Date("2026-09-22T12:00:00Z"));
    await setGoals(PLAN_GOALS);

    expect((await weightPlan()).headline).toEqual({
      code: "not_enough_data",
      tone: "neutral",
    });

    await logWeight("2026-09-22", 90);

    expect((await weightPlan()).headline).toEqual({
      code: "not_enough_data",
      tone: "neutral",
    });
  });

  it("has no headline without a plan, whatever the weights", async () => {
    await setGoals({ targetWeightKg: 80 });
    await logWeight("2026-11-10", 90);

    expect((await weightPlan()).headline).toBeNull();
  });

  it("has no status while the latest weight is older than the plan", async () => {
    await setGoals(PLAN_GOALS);
    await logWeight("2026-08-31", 102);

    expect((await weightPlan()).status).toBeNull();
  });

  it("gives no pace once the target date has passed", async () => {
    await setGoals(PLAN_GOALS);
    await logWeight("2026-11-10", 82);

    expect((await weightPlan()).status).toMatchObject({
      fastKg: 80,
      slowKg: 80,
      position: "behind",
      requiredKgPerWeek: null,
    });
  });

  it("gives the corridor of today once the plan has started", async () => {
    clock.moveTo(new Date("2026-09-22T12:00:00Z"));
    await setGoals(PLAN_GOALS);

    expect((await weightPlan()).corridorToday).toEqual({
      date: "2026-09-22",
      fastKg: 86.737,
      slowKg: 94.263,
    });
  });

  it("has no corridor of today on the plan start day", async () => {
    clock.moveTo(new Date("2026-09-01T12:00:00Z"));
    await setGoals(PLAN_GOALS);

    expect((await weightPlan()).corridorToday).toBeNull();
  });

  it("fits the trend of the last 28 days and projects it to the target", async () => {
    await setGoals({
      planStartDate: "2026-09-01",
      planStartWeightKg: 103,
      targetWeightKg: 80,
      targetWeightDate: "2027-09-01",
    });
    await logWeight("2026-09-01", 103);
    for (let offset = -26; offset <= 0; offset += 2) {
      const day = new Date(Date.UTC(2026, 10, 11 + offset));
      await logWeight(day.toISOString().slice(0, 10), 100 - 0.1 * offset);
    }

    const { trend } = await weightPlan();

    expect(trend).toMatchObject({
      position: "ahead",
      kgPerWeek: -0.7,
      projectedDate: "2027-05-30",
      daysFromTargetDate: -94,
    });
    expect(trend.points[0]).toEqual({ date: "2026-10-15", weightKg: 102.7 });
    expect(trend.points[1]).toEqual({ date: "2026-11-11", weightKg: 100 });
    expect(trend.points.at(-1)).toEqual({ date: "2027-05-30", weightKg: 80 });
  });

  it("gives the next threshold from the journey start, without estimate while there is no trend", async () => {
    await setGoals({ targetWeightKg: 80 });
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-11-10", 101.7);

    expect((await weightPlan()).nextThreshold).toEqual({
      thresholdKg: 100,
      fromKg: 111.5,
      remainingKg: 1.7,
      progress: 0.852174,
      estimatedDate: null,
    });
  });

  it("estimates when the trend reaches the next threshold", async () => {
    await setGoals({ targetWeightKg: 78 });
    await logWeight("2026-02-01", 111.5);
    for (let offset = -26; offset <= 0; offset += 2) {
      const day = new Date(Date.UTC(2026, 10, 11 + offset));
      await logWeight(
        day.toISOString().slice(0, 10),
        Math.round(974 - offset) / 10,
      );
    }

    expect((await weightPlan()).nextThreshold).toEqual({
      thresholdKg: 95,
      fromKg: 100,
      remainingKg: 2.4,
      progress: 0.52,
      estimatedDate: "2026-12-05",
    });
  });

  it("ends the thresholds with the target weight, then has none once it is reached", async () => {
    await setGoals({ targetWeightKg: 78 });
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-11-10", 79);

    expect((await weightPlan()).nextThreshold).toMatchObject({
      thresholdKg: 78,
      fromKg: 80,
      remainingKg: 1,
      progress: 0.5,
    });

    await logWeight("2026-11-11", 78);

    expect((await weightPlan()).nextThreshold).toBeNull();
  });

  it("follows the fixed thresholds down to 80 kg without a target", async () => {
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-11-10", 81.2);

    expect((await weightPlan()).nextThreshold).toMatchObject({
      thresholdKg: 80,
      fromKg: 85,
      remainingKg: 1.2,
    });

    await logWeight("2026-11-11", 80);

    expect((await weightPlan()).nextThreshold).toMatchObject({
      thresholdKg: 80,
      remainingKg: 0,
      progress: 1,
    });
  });

  it("keeps the threshold of 100 kg at exactly 100 kg and leaves it just below", async () => {
    await setGoals({ targetWeightKg: 80 });
    await logWeight("2026-02-01", 111.5);
    await logWeight("2026-11-10", 100);

    expect((await weightPlan()).nextThreshold).toMatchObject({
      thresholdKg: 100,
      remainingKg: 0,
      progress: 1,
    });

    await logWeight("2026-11-11", 99.9);

    expect((await weightPlan()).nextThreshold).toMatchObject({
      thresholdKg: 95,
      fromKg: 100,
      remainingKg: 4.9,
    });
  });

  it("reports no trend while the last 28 days hold too few weights", async () => {
    await setGoals(PLAN_GOALS);
    await logWeight("2026-11-01", 101);
    await logWeight("2026-11-11", 100);

    const { trend } = await weightPlan();

    expect(trend.position).toBe("no_trend");
    expect(trend.kgPerWeek).toBeNull();
    expect(trend.points).toEqual([]);
  });
});
