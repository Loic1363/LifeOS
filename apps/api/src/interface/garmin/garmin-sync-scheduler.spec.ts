import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { ScriptedGarminSource } from "../../../test/scripted-garmin-source.js";
import {
  FIRST_SCHEDULED_SYNC_DELAY_MILLISECONDS,
  STARTUP_SYNC_FRESHNESS_MILLISECONDS,
  isStartupSyncDue,
  syncScheduleFor,
} from "../../application/garmin/sync-schedule.js";
import { SyncGarmin } from "../../application/garmin/sync-garmin.js";
import {
  type GarminSyncEntry,
  type GarminSyncOutcome,
  NO_SYNC_COUNTS,
} from "../../domain/garmin/garmin-sync.js";
import { GarminSyncScheduler } from "./garmin-sync-scheduler.js";
import { syncSummaryText } from "./garmin-sync-logging.js";

const MINUTE = 60_000;
const START = new Date("2026-11-13T09:00:00Z");

function minutesBeforeStart(minutes: number): Date {
  return new Date(START.getTime() - minutes * MINUTE);
}

function earlierSync(
  outcome: GarminSyncOutcome,
  finishedMinutesBeforeStart: number,
): GarminSyncEntry {
  return {
    id: 1,
    trigger: "scheduled",
    startedAt: minutesBeforeStart(finishedMinutesBeforeStart + 1),
    finishedAt: minutesBeforeStart(finishedMinutesBeforeStart),
    from: { year: 2026, month: 11, day: 10 },
    to: { year: 2026, month: 11, day: 13 },
    outcome,
    errorCode: outcome === "failed" ? "rate_limited" : null,
    requests: 4,
    counts: NO_SYNC_COUNTS,
  };
}

describe("isStartupSyncDue", () => {
  it("is due without any successful sync", () => {
    expect(isStartupSyncDue(null, START)).toBe(true);
  });

  it("is not due until 30 minutes after the last successful sync", () => {
    expect(STARTUP_SYNC_FRESHNESS_MILLISECONDS).toBe(30 * MINUTE);
    expect(isStartupSyncDue(minutesBeforeStart(29), START)).toBe(false);
    expect(isStartupSyncDue(minutesBeforeStart(30), START)).toBe(true);
    expect(isStartupSyncDue(minutesBeforeStart(31), START)).toBe(true);
  });
});

describe("syncScheduleFor", () => {
  it("runs one minute after the start, then at the configured interval", () => {
    expect(syncScheduleFor(true, 180)).toEqual({
      enabled: true,
      schedule: {
        firstDelayMilliseconds: MINUTE,
        intervalMilliseconds: 180 * MINUTE,
      },
    });
    expect(FIRST_SCHEDULED_SYNC_DELAY_MILLISECONDS).toBe(MINUTE);
  });

  it("is off without a key and with an interval of 0", () => {
    expect(syncScheduleFor(false, 180)).toEqual({
      enabled: false,
      reason: "not_configured",
    });
    expect(syncScheduleFor(true, 0)).toEqual({
      enabled: false,
      reason: "interval_zero",
    });
  });
});

describe("GarminSyncScheduler", () => {
  let syncLog: FakeGarminSyncLog;
  let syncGarmin: SyncGarmin;

  function schedulerAfter(earlier: GarminSyncEntry): GarminSyncScheduler {
    syncLog = new FakeGarminSyncLog([earlier]);
    syncGarmin = new SyncGarmin(
      new ScriptedGarminSource(),
      new FakeGarminRecordRepository(),
      syncLog,
      new FixedClock(START),
    );
    return new GarminSyncScheduler(syncGarmin, syncScheduleFor(true, 180));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    syncLog = new FakeGarminSyncLog();
    syncGarmin = new SyncGarmin(
      new ScriptedGarminSource(),
      new FakeGarminRecordRepository(),
      syncLog,
      new FixedClock(START),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts scheduled syncs after one minute and then every interval", async () => {
    const scheduler = new GarminSyncScheduler(
      syncGarmin,
      syncScheduleFor(true, 180),
    );
    scheduler.onApplicationBootstrap();

    await vi.advanceTimersByTimeAsync(MINUTE - 1);
    expect(syncLog.entries).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(syncLog.entries.map((entry) => entry.trigger)).toEqual([
      "scheduled",
    ]);
    await vi.advanceTimersByTimeAsync(180 * MINUTE);
    expect(syncLog.entries).toHaveLength(2);

    scheduler.onApplicationShutdown();
    expect(scheduler.isActive()).toBe(false);
    await vi.advanceTimersByTimeAsync(360 * MINUTE);
    expect(syncLog.entries).toHaveLength(2);
  });

  it("skips the start-up sync when the last successful sync finished less than 30 minutes ago", async () => {
    const scheduler = schedulerAfter(earlierSync("succeeded", 29));
    scheduler.onApplicationBootstrap();

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(syncLog.entries).toHaveLength(1);
    expect(scheduler.isActive()).toBe(true);

    scheduler.onApplicationShutdown();
  });

  it("keeps the interval of the scheduled syncs after a skipped start-up sync", async () => {
    const scheduler = schedulerAfter(earlierSync("succeeded", 5));
    scheduler.onApplicationBootstrap();

    await vi.advanceTimersByTimeAsync(MINUTE + 180 * MINUTE - 1);
    expect(syncLog.entries).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(syncLog.entries.map((entry) => entry.trigger)).toEqual([
      "scheduled",
      "scheduled",
    ]);
    await vi.advanceTimersByTimeAsync(180 * MINUTE);
    expect(syncLog.entries).toHaveLength(3);

    scheduler.onApplicationShutdown();
  });

  it("runs the start-up sync when the last successful sync finished 30 minutes ago", async () => {
    const scheduler = schedulerAfter(earlierSync("succeeded", 30));
    scheduler.onApplicationBootstrap();

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(syncLog.entries).toHaveLength(2);

    scheduler.onApplicationShutdown();
  });

  it("runs the start-up sync after a recent failed sync", async () => {
    const scheduler = schedulerAfter(earlierSync("failed", 5));
    scheduler.onApplicationBootstrap();

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(syncLog.entries).toHaveLength(2);

    scheduler.onApplicationShutdown();
  });

  it("never starts a sync when it is off", async () => {
    const scheduler = new GarminSyncScheduler(
      syncGarmin,
      syncScheduleFor(true, 0),
    );
    scheduler.onApplicationBootstrap();

    expect(scheduler.isActive()).toBe(false);
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE);
    expect(syncLog.entries).toHaveLength(0);
  });
});

describe("syncSummaryText", () => {
  it("names the outcome, the counts and the requests, never a value", () => {
    expect(
      syncSummaryText({
        id: 7,
        trigger: "scheduled",
        startedAt: new Date("2026-11-13T09:00:00Z"),
        finishedAt: new Date("2026-11-13T09:00:20Z"),
        from: { year: 2026, month: 11, day: 10 },
        to: { year: 2026, month: 11, day: 13 },
        outcome: "failed",
        errorCode: "rate_limited",
        requests: 3,
        counts: {
          dailySummaries: { created: 1, updated: 2 },
          sleep: { created: 0, updated: 1 },
          activities: { created: 0, updated: 0 },
        },
      }),
    ).toBe(
      "Garmin sync 7 (scheduled) failed (rate_limited): daily summaries 1 created 2 updated, sleep 0 created 1 updated, activities 0 created 0 updated; 3 requests",
    );
  });

  it("says request in the singular for one request", () => {
    expect(
      syncSummaryText({
        id: 8,
        trigger: "manual",
        startedAt: new Date("2026-11-13T09:00:00Z"),
        finishedAt: new Date("2026-11-13T09:00:01Z"),
        from: { year: 2026, month: 11, day: 13 },
        to: { year: 2026, month: 11, day: 13 },
        outcome: "failed",
        errorCode: "key_rejected",
        requests: 1,
        counts: {
          dailySummaries: { created: 0, updated: 0 },
          sleep: { created: 0, updated: 0 },
          activities: { created: 0, updated: 0 },
        },
      }),
    ).toMatch(/; 1 request$/);
  });
});
