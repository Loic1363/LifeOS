import { beforeEach, describe, expect, it } from "vitest";
import { FakeGarminRecordRepository } from "../../../test/fake-garmin-records.js";
import { FakeGarminSyncLog } from "../../../test/fake-garmin-sync-log.js";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { ScriptedGarminSource } from "../../../test/scripted-garmin-source.js";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { GarminSyncEntry } from "../../domain/garmin/garmin-sync.js";
import type { DateRange } from "../../domain/garmin/sync-range.js";
import { type GarminSyncObserver, SyncGarmin } from "./sync-garmin.js";

const MORNING_OF_THE_THIRTEENTH = new Date("2026-11-13T09:00:00Z");
const NOVEMBER_TENTH = unsafeCalendarDate(2026, 11, 10);
const NOVEMBER_ELEVENTH = unsafeCalendarDate(2026, 11, 11);
const NOVEMBER_TWELFTH = unsafeCalendarDate(2026, 11, 12);

let source: ScriptedGarminSource;
let records: FakeGarminRecordRepository;
let syncLog: FakeGarminSyncLog;
let clock: FixedClock;
let finished: GarminSyncEntry[];
let unexpected: unknown[];

function observer(): GarminSyncObserver {
  return {
    syncFinished: (entry) => finished.push(entry),
    syncFailedUnexpectedly: (_entryId, error) => unexpected.push(error),
  };
}

function syncGarmin(garminSource = source): SyncGarmin {
  return new SyncGarmin(garminSource, records, syncLog, clock, observer());
}

async function syncToEnd(
  sync: SyncGarmin,
  trigger: "manual" | "scheduled" = "manual",
): Promise<GarminSyncEntry> {
  const started = await sync.start(trigger);
  return started.completion;
}

function textOf(range: DateRange): string {
  return `${formatCalendarDate(range.from)}..${formatCalendarDate(range.to)}`;
}

function fillSource(): void {
  source.dailySummaryBatches = [
    [testDailySummary(NOVEMBER_TENTH), testDailySummary(NOVEMBER_ELEVENTH)],
  ];
  source.sleepBatches = [
    [testSleep(NOVEMBER_TENTH)],
    [testSleep(NOVEMBER_TWELFTH)],
  ];
  source.activityBatches = [[testActivity(41, NOVEMBER_ELEVENTH)]];
}

beforeEach(() => {
  source = new ScriptedGarminSource();
  records = new FakeGarminRecordRepository();
  syncLog = new FakeGarminSyncLog();
  clock = new FixedClock(MORNING_OF_THE_THIRTEENTH);
  finished = [];
  unexpected = [];
  fillSource();
});

describe("SyncGarmin", () => {
  it("reads the whole history on the first sync and logs what it stored", async () => {
    const sync = syncGarmin();

    const entry = await syncToEnd(sync);

    expect(source.requestedRanges.map((asked) => asked.resource)).toEqual([
      "dailySummaries",
      "sleeps",
      "activities",
    ]);
    expect(source.requestedRanges.map((asked) => textOf(asked.range))).toEqual([
      "2026-04-16..2026-11-13",
      "2026-04-16..2026-11-13",
      "2026-04-16..2026-11-13",
    ]);
    expect(entry).toMatchObject({
      trigger: "manual",
      outcome: "succeeded",
      errorCode: null,
      requests: 4,
      counts: {
        dailySummaries: { created: 2, updated: 0 },
        sleep: { created: 2, updated: 0 },
        activities: { created: 1, updated: 0 },
      },
    });
    expect(entry.finishedAt).toEqual(MORNING_OF_THE_THIRTEENTH);
    expect(records.sleeps.all()).toHaveLength(2);
    expect(finished).toEqual([entry]);
    expect(sync.running()).toBeNull();
  });

  it("re-reads the three days before the last successful sync", async () => {
    const sync = syncGarmin();
    await syncToEnd(sync);
    clock.moveTo(new Date("2026-11-15T09:00:00Z"));
    source.requestedRanges.length = 0;

    const entry = await syncToEnd(sync, "scheduled");

    expect(textOf(entry)).toBe("2026-11-10..2026-11-15");
    expect(source.requestedRanges.map((asked) => textOf(asked.range))).toEqual([
      "2026-11-10..2026-11-15",
      "2026-11-10..2026-11-15",
      "2026-11-10..2026-11-15",
    ]);
  });

  it("creates nothing when the same records arrive again and counts revised ones as updated", async () => {
    const sync = syncGarmin();
    await syncToEnd(sync);
    source.dailySummaryBatches = [
      [
        testDailySummary(NOVEMBER_TENTH),
        testDailySummary(NOVEMBER_ELEVENTH, { steps: 15000 }),
      ],
    ];

    const entry = await syncToEnd(sync);

    expect(entry.counts).toEqual({
      dailySummaries: { created: 0, updated: 1 },
      sleep: { created: 0, updated: 0 },
      activities: { created: 0, updated: 0 },
    });
    expect(records.dailySummaries.all()).toHaveLength(2);
    expect(records.activities.all()).toHaveLength(1);
  });

  it("answers a second start with the running sync instead of starting another", async () => {
    let open = (): void => undefined;
    source.holdUntil(
      new Promise<void>((resolve) => {
        open = resolve;
      }),
    );
    const sync = syncGarmin();

    const first = await sync.start("scheduled");
    const second = await sync.start("manual");

    expect(first.alreadyRunning).toBe(false);
    expect(second.alreadyRunning).toBe(true);
    expect(second.entry.id).toBe(first.entry.id);
    expect(second.entry.trigger).toBe("scheduled");
    expect(sync.running()?.id).toBe(first.entry.id);
    expect(syncLog.entries).toHaveLength(1);
    open();
    await first.completion;
    expect(sync.running()).toBeNull();
    expect((await sync.start("manual")).entry.id).toBe(2);
  });

  it("keeps what was stored before a failure and records the error", async () => {
    source.failOn("sleeps", "rate_limited", 1);
    const sync = syncGarmin();

    const entry = await syncToEnd(sync);

    expect(entry).toMatchObject({
      outcome: "failed",
      errorCode: "rate_limited",
      requests: 3,
      counts: {
        dailySummaries: { created: 2, updated: 0 },
        sleep: { created: 1, updated: 0 },
        activities: { created: 0, updated: 0 },
      },
    });
    expect(records.dailySummaries.all()).toHaveLength(2);
    expect(records.sleeps.all()).toHaveLength(1);
    expect(unexpected).toEqual([]);
  });

  it("starts again from the last successful sync after a failure", async () => {
    const sync = syncGarmin();
    await syncToEnd(sync);
    clock.moveTo(new Date("2026-11-20T09:00:00Z"));
    source.failOn("dailySummaries", "garmin_unavailable");
    await syncToEnd(sync);
    source.stopFailing();

    const entry = await syncToEnd(sync);

    expect(textOf(entry)).toBe("2026-11-10..2026-11-20");
  });

  it("records a sync without a key as not configured and asks Garmin nothing", async () => {
    const unconfigured = new ScriptedGarminSource(false);

    const entry = await syncToEnd(syncGarmin(unconfigured));

    expect(entry).toMatchObject({
      outcome: "failed",
      errorCode: "not_configured",
      requests: 0,
    });
    expect(unconfigured.requestedRanges).toEqual([]);
  });

  it("records an unexpected failure of the store and tells the observer", async () => {
    const failure = new Error("store unavailable");
    records.failNextUpsert = failure;

    const entry = await syncToEnd(syncGarmin());

    expect(entry).toMatchObject({
      outcome: "failed",
      errorCode: "unexpected_response",
    });
    expect(unexpected).toEqual([failure]);
  });

  it("closes syncs that a stopped process left running", async () => {
    await syncLog.start(
      "scheduled",
      { from: NOVEMBER_TENTH, to: NOVEMBER_TWELFTH },
      new Date("2026-11-12T09:00:00Z"),
    );

    expect(await syncGarmin().closeInterrupted()).toBe(1);
    expect(syncLog.entries[0]).toMatchObject({
      outcome: "failed",
      errorCode: "interrupted",
      finishedAt: MORNING_OF_THE_THIRTEENTH,
    });
  });
});
