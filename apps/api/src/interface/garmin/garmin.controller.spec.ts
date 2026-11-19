import {
  type GarminStatusResponse,
  apiErrorResponseSchema,
  garminActivitiesResponseSchema,
  garminDaysResponseSchema,
  garminStatusResponseSchema,
  garminSyncResponseSchema,
  runningWeeksResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import {
  ACTIVITY_DETAIL_PREFIX,
  ACTIVITY_SEARCH_PREFIX,
  DAILY_SUMMARIES_PREFIX,
  FAKE_API_KEY,
  FAKE_BASE_URL,
  FakeGarmin,
  SLEEP_PREFIX,
  garminFixture,
  json,
  status,
} from "../../../test/fake-garmin.js";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import {
  TEST_GARMIN_CONFIGURATION,
  type TestApi,
  startTestApi,
} from "../../../test/start-test-api.js";
import type { GarminSource } from "../../application/garmin/garmin-source.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { FetchFunction } from "../../infrastructure/garmin/garmin-http.js";
import { createGarminSource } from "../../infrastructure/garmin/create-garmin-source.js";
import type { GarminConfiguration } from "../configuration/garmin-configuration.js";

const MORNING_OF_THE_THIRTEENTH = new Date("2026-11-13T10:00:00Z");
const IDLE_CHECKS = 200;

let api: TestApi | undefined;
let records: FakeGarminRecordRepository;
let syncLog: FakeGarminSyncLog;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

function sourceFor(fetch: FetchFunction, clock: FixedClock): GarminSource {
  return createGarminSource(
    {
      apiKey: FAKE_API_KEY,
      baseUrl: FAKE_BASE_URL,
      fetch,
      pause: () => Promise.resolve(),
    },
    clock,
  );
}

function garminWithFixtures(): FakeGarmin {
  return new FakeGarmin()
    .onGet(DAILY_SUMMARIES_PREFIX, json(garminFixture("daily-summaries")))
    .onGet(SLEEP_PREFIX, json(garminFixture("sleep-summaries")))
    .onGet(ACTIVITY_SEARCH_PREFIX, json(garminFixture("activities-page")))
    .onGet(ACTIVITY_DETAIL_PREFIX, json(garminFixture("activity-detail")));
}

async function start(
  options: {
    readonly fetch?: FetchFunction;
    readonly configuration?: Partial<GarminConfiguration>;
  } = {},
): Promise<TestApi> {
  const clock = new FixedClock(MORNING_OF_THE_THIRTEENTH);
  records = new FakeGarminRecordRepository();
  syncLog = new FakeGarminSyncLog();
  const started = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock,
    garminRecords: records,
    garminSyncLog: syncLog,
    ...(options.fetch === undefined
      ? {}
      : { garminSource: sourceFor(options.fetch, clock) }),
    garminConfiguration: {
      ...TEST_GARMIN_CONFIGURATION,
      ...options.configuration,
    },
  });
  api = started;
  return started;
}

async function garminStatus(testApi: TestApi): Promise<GarminStatusResponse> {
  return parseBody(
    await request(testApi.server).get("/api/garmin/status").expect(200),
    garminStatusResponseSchema,
  );
}

async function syncAndWait(testApi: TestApi): Promise<GarminStatusResponse> {
  const response = await request(testApi.server)
    .post("/api/garmin/sync")
    .expect(202);
  const { sync } = parseBody(response, garminSyncResponseSchema);
  for (let check = 0; check < IDLE_CHECKS; check += 1) {
    const current = await garminStatus(testApi);
    if (current.state === "idle" && current.lastSync?.id === sync.id) {
      return current;
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error("The Garmin sync did not finish");
}

describe("GET /api/garmin/status", () => {
  it("reports an unconfigured, idle Garmin without any sync", async () => {
    const testApi = await start();

    expect(await garminStatus(testApi)).toEqual({
      configured: false,
      keyExpiresOn: null,
      keyDaysLeft: null,
      state: "idle",
      running: null,
      lastSync: null,
      lastSuccessAt: null,
      syncIntervalMinutes: 0,
    });
  });

  it("gives the interval of the automatic sync as configured", async () => {
    const testApi = await start({
      configuration: { syncIntervalMinutes: 180 },
    });

    expect((await garminStatus(testApi)).syncIntervalMinutes).toBe(180);
  });

  it("gives the key expiry and the days left", async () => {
    const testApi = await start({
      fetch: new FakeGarmin().fetch,
      configuration: { keyExpiresOn: unsafeCalendarDate(2026, 11, 27) },
    });

    expect(await garminStatus(testApi)).toMatchObject({
      configured: true,
      keyExpiresOn: "2026-11-27",
      keyDaysLeft: 14,
    });
  });
});

describe("POST /api/garmin/sync", () => {
  it("imports the records and reports the sync as the last one", async () => {
    const garmin = garminWithFixtures();
    const testApi = await start({ fetch: garmin.fetch });

    const after = await syncAndWait(testApi);

    expect(after.lastSync).toMatchObject({
      trigger: "manual",
      outcome: "succeeded",
      errorCode: null,
      from: "2026-04-16",
      to: "2026-11-13",
      requests: 11,
      counts: {
        dailySummaries: { created: 3, updated: 0 },
        sleep: { created: 3, updated: 0 },
        activities: { created: 4, updated: 0 },
      },
    });
    expect(after.lastSuccessAt).toBe(MORNING_OF_THE_THIRTEENTH.toISOString());
    expect(garmin.requests).toHaveLength(11);
  });

  it("answers a second request with the running sync", async () => {
    let open = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      open = resolve;
    });
    const garmin = garminWithFixtures();
    const held: FetchFunction = async (url, init) => {
      await gate;
      return garmin.fetch(url, init);
    };
    const testApi = await start({ fetch: held });

    const first = parseBody(
      await request(testApi.server).post("/api/garmin/sync").expect(202),
      garminSyncResponseSchema,
    );
    const second = parseBody(
      await request(testApi.server).post("/api/garmin/sync").expect(202),
      garminSyncResponseSchema,
    );
    const running = await garminStatus(testApi);

    expect(first.sync.outcome).toBe("running");
    expect(second.sync.id).toBe(first.sync.id);
    expect(running.state).toBe("running");
    expect(running.running?.id).toBe(first.sync.id);
    expect(syncLog.entries).toHaveLength(1);
    open();
  });

  it("creates no duplicate when the same records arrive again", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });

    await syncAndWait(testApi);
    const second = await syncAndWait(testApi);

    expect(second.lastSync?.from).toBe("2026-11-10");
    expect(second.lastSync?.counts).toEqual({
      dailySummaries: { created: 0, updated: 0 },
      sleep: { created: 0, updated: 0 },
      activities: { created: 0, updated: 0 },
    });
    expect(records.activities.all()).toHaveLength(4);
  });

  it("reports a sync without a key as not configured and keeps answering", async () => {
    const testApi = await start();

    const after = await syncAndWait(testApi);

    expect(after.lastSync).toMatchObject({
      outcome: "failed",
      errorCode: "not_configured",
      requests: 0,
    });
    await request(testApi.server).get("/api/health").expect(200);
  });

  it("reports a rejected key and keeps answering", async () => {
    const garmin = new FakeGarmin().onToken(status(401));
    const testApi = await start({ fetch: garmin.fetch });

    const after = await syncAndWait(testApi);

    expect(after.lastSync).toMatchObject({
      outcome: "failed",
      errorCode: "key_rejected",
      requests: 1,
    });
    expect(after.lastSuccessAt).toBeNull();
    await request(testApi.server).get("/api/garmin/status").expect(200);
  });

  it("reports Garmin unavailable and keeps what an earlier sync stored", async () => {
    let reachable = true;
    const garmin = garminWithFixtures();
    const flaky: FetchFunction = (url, init) =>
      reachable
        ? garmin.fetch(url, init)
        : Promise.reject(new TypeError("fetch failed"));
    const testApi = await start({ fetch: flaky });
    await syncAndWait(testApi);
    reachable = false;

    const after = await syncAndWait(testApi);

    expect(after.lastSync).toMatchObject({
      outcome: "failed",
      errorCode: "garmin_unavailable",
    });
    expect(records.dailySummaries.all()).toHaveLength(3);
    expect(after.lastSuccessAt).not.toBeNull();
  });
});

describe("GET /api/garmin/days", () => {
  it("gives one day per date with its Garmin values, its night and its runs", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });
    await syncAndWait(testApi);

    const { days } = parseBody(
      await request(testApi.server)
        .get("/api/garmin/days?from=2026-11-09&to=2026-11-12")
        .expect(200),
      garminDaysResponseSchema,
    );

    expect(days.map((day) => day.date)).toEqual([
      "2026-11-09",
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
    ]);
    expect(days[0]).toMatchObject({
      steps: 9842,
      restingHeartRate: 52,
      minHeartRate: 47,
      maxHeartRate: 163,
      averageStress: 28,
      bodyBatteryHighest: 88,
      bodyBatteryLowest: 21,
      activeKcal: 612,
      moderateIntensityMinutes: 24,
      vigorousIntensityMinutes: 31,
      sleep: null,
      running: { distanceM: 8200.4, runs: 1 },
    });
    expect(days[1]?.sleep).toEqual({
      score: 78,
      totalSeconds: 25920,
      deepSeconds: 5400,
      lightSeconds: 14400,
      remSeconds: 6120,
      awakeSeconds: 600,
      startLocal: "2026-11-09T23:40:00",
      endLocal: "2026-11-10T07:25:00",
    });
    expect(days[1]?.running).toEqual({ distanceM: 6400, runs: 1 });
    expect(days[3]).toMatchObject({
      steps: null,
      sleep: null,
      running: { distanceM: 0, runs: 0 },
    });
  });

  it("refuses a future day and a range longer than 366 days", async () => {
    const testApi = await start();

    const future = await request(testApi.server)
      .get("/api/garmin/days?from=2026-11-10&to=2026-11-14")
      .expect(400);
    const long = await request(testApi.server)
      .get("/api/garmin/days?from=2025-11-12&to=2026-11-13")
      .expect(400);

    expect(parseBody(future, apiErrorResponseSchema).error.issues).toEqual([
      { path: "to", message: "must not be in the future" },
    ]);
    expect(parseBody(long, apiErrorResponseSchema).error.issues).toEqual([
      { path: "to", message: "the range must cover at most 366 days" },
    ]);
  });
});

describe("GET /api/garmin/activities", () => {
  it("lists the activities of a range, oldest first, with pace for runs", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });
    await syncAndWait(testApi);

    const { activities } = parseBody(
      await request(testApi.server)
        .get("/api/garmin/activities?from=2026-11-01&to=2026-11-13")
        .expect(200),
      garminActivitiesResponseSchema,
    );

    expect(activities.map((activity) => activity.activityId)).toEqual([
      900001, 900003, 900002, 900004,
    ]);
    expect(activities[0]).toEqual({
      activityId: 900001,
      typeKey: "running",
      name: "Invented morning run",
      isRun: true,
      date: "2026-11-09",
      startLocal: "2026-11-09T07:30:00",
      startUtc: "2026-11-09T06:30:00.000Z",
      distanceM: 8200.4,
      durationSeconds: 2640.5,
      movingDurationSeconds: 2611,
      averageSpeedMps: 3.105,
      paceSecondsPerKm: 322.06,
      averageHeartRate: 148,
      maxHeartRate: 171,
      calories: 612,
      elevationGainM: 42,
    });
  });

  it("keeps only runs when asked", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });
    await syncAndWait(testApi);

    const { activities } = parseBody(
      await request(testApi.server)
        .get("/api/garmin/activities?from=2026-11-01&to=2026-11-13&runs=true")
        .expect(200),
      garminActivitiesResponseSchema,
    );

    expect(activities.map((activity) => activity.typeKey)).toEqual([
      "running",
      "trail_running",
      "running",
    ]);
  });

  it("refuses an unknown filter value", async () => {
    const testApi = await start();

    await request(testApi.server)
      .get("/api/garmin/activities?from=2026-11-01&to=2026-11-13&runs=yes")
      .expect(400);
  });
});

describe("GET /api/garmin/running-weeks", () => {
  it("sums the running distance of each ISO week", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });
    await syncAndWait(testApi);

    const { weeks } = parseBody(
      await request(testApi.server)
        .get("/api/garmin/running-weeks?from=2026-W45&to=2026-W46")
        .expect(200),
      runningWeeksResponseSchema,
    );

    expect(weeks).toEqual([
      {
        isoWeek: "2026-W45",
        from: "2026-11-02",
        to: "2026-11-08",
        distanceM: 0,
        runs: 0,
      },
      {
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-15",
        distanceM: 19600.4,
        runs: 3,
      },
    ]);
  });

  it("cuts the weeks at the through day", async () => {
    const testApi = await start({ fetch: garminWithFixtures().fetch });
    await syncAndWait(testApi);

    const { weeks } = parseBody(
      await request(testApi.server)
        .get(
          "/api/garmin/running-weeks?from=2026-W46&to=2026-W46&through=2026-11-10",
        )
        .expect(200),
      runningWeeksResponseSchema,
    );

    expect(weeks).toEqual([
      {
        isoWeek: "2026-W46",
        from: "2026-11-09",
        to: "2026-11-10",
        distanceM: 14600.4,
        runs: 2,
      },
    ]);
  });

  it("refuses a reversed range, a week in the future and more than 104 weeks", async () => {
    const testApi = await start();
    const issuesOf = async (query: string) =>
      parseBody(
        await request(testApi.server)
          .get(`/api/garmin/running-weeks?${query}`)
          .expect(400),
        apiErrorResponseSchema,
      ).error.issues;

    expect(await issuesOf("from=2026-W46&to=2026-W45")).toEqual([
      { path: "to", message: "must not be before from" },
    ]);
    expect(await issuesOf("from=2026-W46&to=2026-W47")).toEqual([
      { path: "to", message: "must not start in the future" },
    ]);
    expect(await issuesOf("from=2024-W46&to=2026-W46")).toEqual([
      { path: "to", message: "the range must cover at most 104 weeks" },
    ]);
  });
});
