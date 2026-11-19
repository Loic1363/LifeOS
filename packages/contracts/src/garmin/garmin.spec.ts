import { describe, expect, it } from "vitest";
import {
  garminActivitiesQuerySchema,
  garminActivitySchema,
  garminDaySchema,
  garminStatusResponseSchema,
  garminSyncSchema,
  localDateTimeSchema,
  runningWeeksQuerySchema,
} from "./garmin.js";

const NO_COUNTS = { created: 0, updated: 0 };

const FINISHED_SYNC = {
  id: 4,
  trigger: "manual",
  startedAt: "2026-11-13T10:00:00.000Z",
  finishedAt: "2026-11-13T10:00:12.000Z",
  from: "2026-11-10",
  to: "2026-11-13",
  outcome: "succeeded",
  errorCode: null,
  requests: 4,
  counts: {
    dailySummaries: { created: 1, updated: 2 },
    sleep: NO_COUNTS,
    activities: NO_COUNTS,
  },
};

const EMPTY_DAY = {
  date: "2026-11-13",
  steps: null,
  restingHeartRate: null,
  minHeartRate: null,
  maxHeartRate: null,
  averageStress: null,
  bodyBatteryHighest: null,
  bodyBatteryLowest: null,
  activeKcal: null,
  moderateIntensityMinutes: null,
  vigorousIntensityMinutes: null,
  sleep: null,
  running: { distanceM: 0, runs: 0 },
};

const NIGHT = {
  score: 78,
  totalSeconds: 25920,
  deepSeconds: 5400,
  lightSeconds: 14400,
  remSeconds: 6120,
  awakeSeconds: 600,
  startLocal: "2026-11-12T23:40:00",
  endLocal: "2026-11-13T07:05:00",
};

const RUN = {
  activityId: 1001,
  typeKey: "running",
  name: "Morning run",
  isRun: true,
  date: "2026-11-12",
  startLocal: "2026-11-12T07:30:00",
  startUtc: "2026-11-12T06:30:00.000Z",
  distanceM: 8200,
  durationSeconds: 2640,
  movingDurationSeconds: 2600,
  averageSpeedMps: 3.1,
  paceSecondsPerKm: 322.58,
  averageHeartRate: 148,
  maxHeartRate: 171,
  calories: 610,
  elevationGainM: 42,
};

describe("garminSyncSchema", () => {
  it("accepts a finished sync with its counts per resource", () => {
    expect(garminSyncSchema.parse(FINISHED_SYNC)).toEqual(FINISHED_SYNC);
  });

  it("refuses an unknown error code and negative counts", () => {
    expect(
      garminSyncSchema.safeParse({ ...FINISHED_SYNC, errorCode: "boom" })
        .success,
    ).toBe(false);
    expect(
      garminSyncSchema.safeParse({
        ...FINISHED_SYNC,
        counts: {
          ...FINISHED_SYNC.counts,
          sleep: { created: -1, updated: 0 },
        },
      }).success,
    ).toBe(false);
  });
});

describe("garminStatusResponseSchema", () => {
  it("accepts an unconfigured status without any sync", () => {
    const status = {
      configured: false,
      keyExpiresOn: null,
      keyDaysLeft: null,
      state: "idle",
      running: null,
      lastSync: null,
      lastSuccessAt: null,
      syncIntervalMinutes: 180,
    };

    expect(garminStatusResponseSchema.parse(status)).toEqual(status);
  });

  it("accepts a negative number of days left for an expired key", () => {
    expect(
      garminStatusResponseSchema.safeParse({
        configured: true,
        keyExpiresOn: "2026-11-01",
        keyDaysLeft: -12,
        state: "idle",
        running: null,
        lastSync: FINISHED_SYNC,
        lastSuccessAt: FINISHED_SYNC.finishedAt,
        syncIntervalMinutes: 0,
      }).success,
    ).toBe(true);
  });

  it("carries the configured sync interval, where 0 means no automatic sync", () => {
    const status = {
      configured: true,
      keyExpiresOn: null,
      keyDaysLeft: null,
      state: "idle",
      running: null,
      lastSync: null,
      lastSuccessAt: null,
    };

    expect(garminStatusResponseSchema.safeParse(status).success).toBe(false);
    expect(
      garminStatusResponseSchema.safeParse({
        ...status,
        syncIntervalMinutes: -1,
      }).success,
    ).toBe(false);
    expect(
      garminStatusResponseSchema.parse({ ...status, syncIntervalMinutes: 0 })
        .syncIntervalMinutes,
    ).toBe(0);
  });
});

describe("garminDaySchema", () => {
  it("accepts a day without any Garmin record", () => {
    expect(garminDaySchema.parse(EMPTY_DAY)).toEqual(EMPTY_DAY);
  });

  it("refuses a sleep score above 100", () => {
    expect(
      garminDaySchema.safeParse({
        ...EMPTY_DAY,
        sleep: { ...NIGHT, score: 101 },
      }).success,
    ).toBe(false);
    expect(
      garminDaySchema.safeParse({ ...EMPTY_DAY, sleep: NIGHT }).success,
    ).toBe(true);
  });
});

describe("garminActivitySchema", () => {
  it("accepts a run and refuses a negative distance", () => {
    expect(garminActivitySchema.parse(RUN)).toEqual(RUN);
    expect(
      garminActivitySchema.safeParse({ ...RUN, distanceM: -1 }).success,
    ).toBe(false);
  });
});

describe("localDateTimeSchema", () => {
  it("accepts a wall time without offset only", () => {
    expect(localDateTimeSchema.safeParse("2026-11-12T23:40:00").success).toBe(
      true,
    );
    expect(
      localDateTimeSchema.safeParse("2026-11-12T23:40:00.000Z").success,
    ).toBe(false);
  });
});

describe("query schemas", () => {
  it("reads the runs filter as text", () => {
    expect(
      garminActivitiesQuerySchema.parse({
        from: "2026-11-01",
        to: "2026-11-13",
        runs: "true",
      }),
    ).toEqual({ from: "2026-11-01", to: "2026-11-13", runs: "true" });
    expect(
      garminActivitiesQuerySchema.safeParse({
        from: "2026-11-01",
        to: "2026-11-13",
        runs: "yes",
      }).success,
    ).toBe(false);
  });

  it("takes ISO weeks and an optional through day for running weeks", () => {
    expect(
      runningWeeksQuerySchema.safeParse({ from: "2026-W35", to: "2026-W46" })
        .success,
    ).toBe(true);
    expect(
      runningWeeksQuerySchema.safeParse({
        from: "2026-W35",
        to: "2026-W46",
        through: "2026-11-12",
      }).success,
    ).toBe(true);
  });
});
