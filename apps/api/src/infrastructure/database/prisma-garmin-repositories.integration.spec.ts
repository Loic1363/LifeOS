import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { NO_SYNC_COUNTS } from "../../domain/garmin/garmin-sync.js";
import { PrismaGarminRecordRepository } from "./prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "./prisma-garmin-sync-log.js";

const prisma = createTestPrismaClient();
const records = new PrismaGarminRecordRepository(prisma);
const syncLog = new PrismaGarminSyncLog(prisma);

const NOVEMBER_NINTH = unsafeCalendarDate(2026, 11, 9);
const NOVEMBER_TENTH = unsafeCalendarDate(2026, 11, 10);
const FIRST_FETCH = new Date("2026-11-10T08:00:00Z");
const SECOND_FETCH = new Date("2026-11-10T11:00:00Z");

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaGarminRecordRepository", () => {
  it("creates new days, updates revised ones and leaves the rest", async () => {
    const created = await records.upsertDailySummaries(
      [testDailySummary(NOVEMBER_NINTH), testDailySummary(NOVEMBER_TENTH)],
      FIRST_FETCH,
    );
    const revised = await records.upsertDailySummaries(
      [
        testDailySummary(NOVEMBER_NINTH),
        testDailySummary(NOVEMBER_TENTH, { steps: 12000 }),
      ],
      SECOND_FETCH,
    );

    expect(created).toEqual({ created: 2, updated: 0 });
    expect(revised).toEqual({ created: 0, updated: 1 });
    expect(await prisma.garminDailySummary.count()).toBe(2);
    const stored = await records.findDailySummaries(
      NOVEMBER_NINTH,
      NOVEMBER_TENTH,
    );
    expect(stored.map((summary) => summary.steps)).toEqual([8000, 12000]);
    const rows = await prisma.garminDailySummary.findMany({
      orderBy: { date: "asc" },
    });
    expect(rows.map((row) => row.fetchedAt.toISOString())).toEqual([
      SECOND_FETCH.toISOString(),
      SECOND_FETCH.toISOString(),
    ]);
  });

  it("keeps one row per date when a batch repeats a date", async () => {
    const counts = await records.upsertSleeps(
      [
        testSleep(NOVEMBER_TENTH, { score: 60 }),
        testSleep(NOVEMBER_TENTH, { score: 80 }),
      ],
      FIRST_FETCH,
    );

    expect(counts).toEqual({ created: 1, updated: 0 });
    const [sleep] = await records.findSleeps(NOVEMBER_TENTH, NOVEMBER_TENTH);
    expect(sleep?.score).toBe(80);
  });

  it("stores sleep times as UTC instants and local wall times", async () => {
    await records.upsertSleeps([testSleep(NOVEMBER_TENTH)], FIRST_FETCH);

    const [sleep] = await records.findSleeps(NOVEMBER_TENTH, NOVEMBER_TENTH);
    expect(sleep?.startLocal).toBe("2026-11-10T00:30:00");
    expect(sleep?.endLocal).toBe("2026-11-10T07:05:00");
    expect(sleep?.startUtc?.toISOString()).toBe("2026-11-09T22:30:00.000Z");
    expect(sleep?.rawPayload).toEqual({
      calendarDate: "2026-11-10",
      sleepScores: { overall: { value: 75 } },
    });
  });

  it("upserts activities by their Garmin identifier", async () => {
    await records.upsertActivities(
      [testActivity(21, NOVEMBER_NINTH), testActivity(22, NOVEMBER_TENTH)],
      FIRST_FETCH,
    );
    const again = await records.upsertActivities(
      [
        testActivity(21, NOVEMBER_NINTH),
        testActivity(22, NOVEMBER_TENTH, { distanceM: 8100 }),
      ],
      SECOND_FETCH,
    );

    expect(again).toEqual({ created: 0, updated: 1 });
    expect(await prisma.garminActivity.count()).toBe(2);
    const activities = await records.findActivities(
      NOVEMBER_TENTH,
      NOVEMBER_TENTH,
    );
    expect(activities.map((activity) => activity.activityId)).toEqual([22]);
    expect(activities[0]?.distanceM).toBe(8100);
    expect(activities[0]?.startLocal).toBe("2026-11-10T18:30:00");
  });

  it("refuses values outside the checked ranges", async () => {
    await expect(
      records.upsertSleeps(
        [testSleep(NOVEMBER_TENTH, { score: 101 })],
        FIRST_FETCH,
      ),
    ).rejects.toThrow();
    await expect(
      records.upsertActivities(
        [testActivity(23, NOVEMBER_TENTH, { distanceM: -5 })],
        FIRST_FETCH,
      ),
    ).rejects.toThrow();
    await expect(
      records.upsertSleeps(
        [testSleep(NOVEMBER_TENTH, { deepSeconds: -1 })],
        FIRST_FETCH,
      ),
    ).rejects.toThrow();
    expect(await records.holdsRecords()).toBe(false);
  });

  it("removes every record on demand", async () => {
    await records.upsertDailySummaries(
      [testDailySummary(NOVEMBER_TENTH)],
      FIRST_FETCH,
    );
    expect(await records.holdsRecords()).toBe(true);

    await records.removeAll();

    expect(await records.holdsRecords()).toBe(false);
  });
});

describe("PrismaGarminSyncLog", () => {
  const range = { from: NOVEMBER_NINTH, to: NOVEMBER_TENTH };

  it("records a sync from start to finish", async () => {
    const started = await syncLog.start("manual", range, FIRST_FETCH);
    const finished = await syncLog.finish(started.id, {
      finishedAt: SECOND_FETCH,
      outcome: "succeeded",
      errorCode: null,
      requests: 4,
      counts: { ...NO_SYNC_COUNTS, sleep: { created: 2, updated: 1 } },
    });

    expect(started.outcome).toBe("running");
    expect(finished).toMatchObject({
      id: started.id,
      trigger: "manual",
      outcome: "succeeded",
      requests: 4,
      counts: { sleep: { created: 2, updated: 1 } },
    });
    expect(formatCalendarDate(finished.to)).toBe("2026-11-10");
    expect(await syncLog.latestSucceeded()).toEqual(finished);
  });

  it("tells the latest sync apart from the latest successful one", async () => {
    const first = await syncLog.start("scheduled", range, FIRST_FETCH);
    await syncLog.finish(first.id, {
      finishedAt: FIRST_FETCH,
      outcome: "succeeded",
      errorCode: null,
      requests: 3,
      counts: NO_SYNC_COUNTS,
    });
    const second = await syncLog.start("manual", range, SECOND_FETCH);
    await syncLog.finish(second.id, {
      finishedAt: SECOND_FETCH,
      outcome: "failed",
      errorCode: "garmin_unavailable",
      requests: 1,
      counts: NO_SYNC_COUNTS,
    });

    expect((await syncLog.latest())?.errorCode).toBe("garmin_unavailable");
    expect((await syncLog.latestSucceeded())?.id).toBe(first.id);
  });

  it("gives the latest finished sync while another one runs", async () => {
    const first = await syncLog.start("scheduled", range, FIRST_FETCH);
    await syncLog.finish(first.id, {
      finishedAt: FIRST_FETCH,
      outcome: "failed",
      errorCode: "rate_limited",
      requests: 2,
      counts: NO_SYNC_COUNTS,
    });
    const running = await syncLog.start("manual", range, SECOND_FETCH);

    expect((await syncLog.latest())?.id).toBe(running.id);
    expect(await syncLog.latestFinished()).toMatchObject({
      id: first.id,
      outcome: "failed",
      errorCode: "rate_limited",
    });
  });

  it("marks syncs left running as interrupted", async () => {
    await syncLog.start("manual", range, FIRST_FETCH);

    expect(await syncLog.interruptRunning(SECOND_FETCH)).toBe(1);
    expect(await syncLog.latest()).toMatchObject({
      outcome: "failed",
      errorCode: "interrupted",
    });
    expect(await syncLog.latestSucceeded()).toBeNull();
  });

  it("refuses a range that ends before it starts", async () => {
    await expect(
      syncLog.start(
        "manual",
        { from: NOVEMBER_TENTH, to: NOVEMBER_NINTH },
        FIRST_FETCH,
      ),
    ).rejects.toThrow();
  });
});
