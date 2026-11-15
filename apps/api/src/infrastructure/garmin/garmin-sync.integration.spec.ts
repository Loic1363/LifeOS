import { afterAll, beforeEach, describe, expect, it } from "vitest";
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
  queryOf,
  status,
} from "../../../test/fake-garmin.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { SyncGarmin } from "../../application/garmin/sync-garmin.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import { PrismaGarminRecordRepository } from "../database/prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "../database/prisma-garmin-sync-log.js";
import { createGarminSource } from "./create-garmin-source.js";

const prisma = createTestPrismaClient();
const records = new PrismaGarminRecordRepository(prisma);
const syncLog = new PrismaGarminSyncLog(prisma);
const MORNING_OF_THE_THIRTEENTH = new Date("2026-11-13T10:00:00Z");

let garmin: FakeGarmin;
let clock: FixedClock;
let syncGarmin: SyncGarmin;

function withFixtures(fake: FakeGarmin): FakeGarmin {
  return fake
    .onGet(DAILY_SUMMARIES_PREFIX, json(garminFixture("daily-summaries")))
    .onGet(SLEEP_PREFIX, json(garminFixture("sleep-summaries")))
    .onGet(ACTIVITY_SEARCH_PREFIX, json(garminFixture("activities-page")))
    .onGet(ACTIVITY_DETAIL_PREFIX, json(garminFixture("activity-detail")));
}

async function syncToEnd() {
  const started = await syncGarmin.start("manual");
  return started.completion;
}

async function storedCounts() {
  return {
    dailySummaries: await prisma.garminDailySummary.count(),
    sleep: await prisma.garminSleep.count(),
    activities: await prisma.garminActivity.count(),
    syncs: await prisma.garminSync.count(),
  };
}

beforeEach(async () => {
  await truncateAll(prisma);
  garmin = withFixtures(new FakeGarmin());
  clock = new FixedClock(MORNING_OF_THE_THIRTEENTH);
  syncGarmin = new SyncGarmin(
    createGarminSource(
      {
        apiKey: FAKE_API_KEY,
        baseUrl: FAKE_BASE_URL,
        fetch: garmin.fetch,
        pause: () => Promise.resolve(),
      },
      clock,
    ),
    records,
    syncLog,
    clock,
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("a Garmin sync into the database", () => {
  it("stores every record with its payload and logs the sync", async () => {
    const entry = await syncToEnd();

    expect(entry).toMatchObject({
      outcome: "succeeded",
      requests: 11,
      counts: {
        dailySummaries: { created: 3, updated: 0 },
        sleep: { created: 3, updated: 0 },
        activities: { created: 4, updated: 0 },
      },
    });
    expect(await storedCounts()).toEqual({
      dailySummaries: 3,
      sleep: 3,
      activities: 4,
      syncs: 1,
    });
    const day = await prisma.garminDailySummary.findFirstOrThrow({
      where: { date: new Date("2026-11-11T00:00:00Z") },
    });
    expect(day.rawPayload).toMatchObject({
      futureField: { nested: [1, 2, 3] },
    });
    expect(day.fetchedAt).toEqual(MORNING_OF_THE_THIRTEENTH);
    expect(await syncLog.latestSucceeded()).toEqual(entry);
  });

  it("re-reads the last three days, updates revised records and duplicates nothing", async () => {
    await syncToEnd();
    garmin.requests.length = 0;
    garmin.onGet(
      DAILY_SUMMARIES_PREFIX,
      json(garminFixture("daily-summaries-revised")),
    );
    clock.moveTo(new Date("2026-11-13T13:00:00Z"));

    const entry = await syncToEnd();

    expect(formatCalendarDate(entry.from)).toBe("2026-11-10");
    expect(
      queryOf(garmin.requestsTo(DAILY_SUMMARIES_PREFIX)[0]).get("startDate"),
    ).toBe("2026-11-10");
    expect(queryOf(garmin.requestsTo(SLEEP_PREFIX)[0]).get("startDate")).toBe(
      "2026-11-10",
    );
    expect(entry.counts).toEqual({
      dailySummaries: { created: 1, updated: 1 },
      sleep: { created: 0, updated: 0 },
      activities: { created: 0, updated: 0 },
    });
    expect(await storedCounts()).toEqual({
      dailySummaries: 4,
      sleep: 3,
      activities: 4,
      syncs: 2,
    });
    const revised = await prisma.garminDailySummary.findFirstOrThrow({
      where: { date: new Date("2026-11-11T00:00:00Z") },
    });
    expect(revised.steps).toBe(11250);
    expect(revised.fetchedAt).toEqual(new Date("2026-11-13T13:00:00Z"));
  });

  it("keeps the stored records and logs the error when Garmin fails", async () => {
    await syncToEnd();
    garmin.onGet(SLEEP_PREFIX, status(503));

    const entry = await syncToEnd();

    expect(entry).toMatchObject({
      outcome: "failed",
      errorCode: "garmin_unavailable",
      counts: { dailySummaries: { created: 0, updated: 0 } },
    });
    expect(await storedCounts()).toEqual({
      dailySummaries: 3,
      sleep: 3,
      activities: 4,
      syncs: 2,
    });
    const logged = await prisma.garminSync.findMany({ orderBy: { id: "asc" } });
    expect(logged.map((row) => [row.outcome, row.errorCode])).toEqual([
      ["succeeded", null],
      ["failed", "garmin_unavailable"],
    ]);
  });
});
