import { PrismaPg } from "@prisma/adapter-pg";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "../../src/infrastructure/database/create-prisma-client.js";
import { PrismaClient } from "../../src/infrastructure/database/generated/prisma/client.js";
import { withUtcSession } from "../../src/infrastructure/database/utc-session.js";
import {
  createScratchDatabase,
  dropScratchDatabase,
  rowsInUtc,
  scratchDatabaseUrl,
  tableHashes,
} from "../../test/integration/scratch-database.js";
import { applyMigrations } from "../apply-migrations.ts";
import { type InstantColumn, inventoryDifference } from "./instant-columns.ts";
import { InstantsDoubt } from "./instant-correction-rules.ts";
import {
  type InstantsSettlement,
  settleInstants,
  unaskedSessionZone,
} from "./instant-correction.ts";

const HOUR = 60 * 60 * 1000;
const BRUSSELS = "Europe/Brussels";
const SETUP_LIMIT_MS = 180_000;
const TEST_LIMIT_MS = 60_000;

const TEMPLATE = "lifeos_instants_template_test";
const SHIFTED = "lifeos_instants_shifted_test";
const ALWAYS_UTC = "lifeos_instants_utc_test";
const FIXED_ON_BRUSSELS = "lifeos_instants_fixed_test";
const DOUBT = "lifeos_instants_doubt_test";
const EMPTY = "lifeos_instants_empty_test";
const SCRATCH_DATABASES = [
  TEMPLATE,
  SHIFTED,
  ALWAYS_UTC,
  FIXED_ON_BRUSSELS,
  DOUBT,
  EMPTY,
];

const INSTANTS: readonly (readonly [string, string])[] = [
  ["winter", "2026-11-27T23:56:02.000Z"],
  ["summer", "2026-07-15T21:10:00.000Z"],
  ["skipped hour, wall 01:30", "2026-03-29T01:30:00.000Z"],
  ["skipped hour, wall 02:00", "2026-03-29T02:00:00.000Z"],
  ["skipped hour, wall 02:30", "2026-03-29T02:30:00.000Z"],
  ["skipped hour, wall 03:00", "2026-03-29T03:00:00.000Z"],
  ["repeated hour, wall 00:30", "2026-10-25T00:30:00.000Z"],
  ["repeated hour, wall 01:30", "2026-10-25T01:30:00.000Z"],
  ["repeated hour, wall 02:30", "2026-10-25T02:30:00.000Z"],
  ["repeated hour, wall 03:00", "2026-10-25T03:00:00.000Z"],
];

const READ_ONE_HOUR_LATE: ReadonlySet<string> = new Set([
  "skipped hour, wall 02:00",
  "skipped hour, wall 02:30",
]);

const STORED_EARLY_BY_HOURS: Readonly<Record<string, number>> = {
  winter: 1,
  summer: 2,
  "skipped hour, wall 01:30": 1,
  "skipped hour, wall 02:00": 1,
  "skipped hour, wall 02:30": 1,
  "skipped hour, wall 03:00": 2,
  "repeated hour, wall 00:30": 2,
  "repeated hour, wall 01:30": 2,
  "repeated hour, wall 02:30": 1,
  "repeated hour, wall 03:00": 1,
};

interface Sleep {
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly withPayload: boolean;
}

const SLEEPS: readonly Sleep[] = [
  {
    date: "2026-07-15",
    start: "2026-07-15T21:10:00.000Z",
    end: "2026-07-16T05:02:00.000Z",
    withPayload: true,
  },
  {
    date: "2026-11-20",
    start: "2026-11-19T22:27:00.000Z",
    end: "2026-11-20T05:01:00.000Z",
    withPayload: true,
  },
  {
    date: "2026-03-29",
    start: "2026-03-28T22:00:00.000Z",
    end: "2026-03-29T02:30:00.000Z",
    withPayload: true,
  },
  {
    date: "2026-11-21",
    start: "2026-11-20T22:40:00.000Z",
    end: "2026-11-21T06:10:00.000Z",
    withPayload: false,
  },
];

const IMPORTED_SLEEP: Sleep = {
  date: "2026-06-01",
  start: "2026-05-31T21:00:00.000Z",
  end: "2026-06-01T05:00:00.000Z",
  withPayload: true,
};

const RUN_START = "2026-05-25T05:56:00.000Z";
const WALK_START = "2026-11-22T09:00:00.000Z";
const DRINK = "2026-11-20T21:10:00.000Z";
const RESET = "2026-11-27T23:04:43.000Z";
const RESET_BACKUP = "2026-11-27T23:04:41.000Z";
const RESET_BACKUP_NAME = "lifeos-2026-11-27T23-04-41Z-pre-reset";
const IMPORTED_SYNC = "2026-11-19T19:32:00.000Z";
const FETCHED = "2026-11-27T23:56:02.000Z";

function instant(text: string): Date {
  return new Date(text);
}

function laterBy(text: string, hours: number): string {
  return new Date(Date.parse(text) + hours * HOUR).toISOString();
}

function sleepPayload(sleep: Sleep): Record<string, number | string> {
  return sleep.withPayload
    ? {
        calendarDate: sleep.date,
        sleepStartTimestampGMT: Date.parse(sleep.start),
        sleepEndTimestampGMT: Date.parse(sleep.end),
      }
    : { calendarDate: sleep.date };
}

function clientOfVersionBefore(databaseUrl: string): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
}

async function writeSyncs(prisma: PrismaClient): Promise<void> {
  for (const [label, sent] of INSTANTS) {
    await prisma.garminSync.create({
      data: {
        trigger: "manual",
        startedAt: instant(sent),
        rangeFrom: instant("2026-01-01"),
        rangeTo: instant("2026-01-02"),
        outcome: "succeeded",
        errorCode: label,
      },
    });
  }
}

async function writeGarminRecords(prisma: PrismaClient): Promise<void> {
  for (const sleep of SLEEPS) {
    await prisma.garminSleep.create({
      data: {
        date: instant(sleep.date),
        startUtc: instant(sleep.start),
        endUtc: instant(sleep.end),
        startLocal: instant(`${sleep.date}T23:10:00.000Z`),
        endLocal: instant(`${sleep.date}T07:02:00.000Z`),
        rawPayload: sleepPayload(sleep),
        fetchedAt: instant(FETCHED),
      },
    });
  }
  await prisma.garminActivity.create({
    data: {
      activityId: 1n,
      typeKey: "running",
      localDate: instant("2026-05-25"),
      startLocal: instant("2026-05-25T07:56:00.000Z"),
      startUtc: instant(RUN_START),
      rawPayload: { startTimeGMT: "2026-05-25 05:56:00" },
      fetchedAt: instant(FETCHED),
    },
  });
  await prisma.garminActivity.create({
    data: {
      activityId: 2n,
      typeKey: "walking",
      localDate: instant("2026-11-22"),
      startLocal: instant("2026-11-22T10:00:00.000Z"),
      startUtc: instant(WALK_START),
      rawPayload: { beginTimestamp: Date.parse(WALK_START) },
      fetchedAt: instant(FETCHED),
    },
  });
}

async function writeDayAndFreshStart(prisma: PrismaClient): Promise<void> {
  await prisma.dayLog.create({ data: { date: instant("2026-11-20") } });
  await prisma.drinkTime.create({
    data: {
      dayDate: instant("2026-11-20"),
      type: "beer",
      position: 0,
      drunkAt: instant(DRINK),
    },
  });
  await prisma.trackingStart.update({
    where: { id: 1 },
    data: { startDate: instant("2026-11-28"), resetAt: instant(RESET) },
  });
  await prisma.freshStart.create({
    data: {
      performedAt: instant(RESET),
      startDate: instant("2026-11-28"),
      categories: ["drinks"],
      backupName: RESET_BACKUP_NAME,
      backupCreatedAt: instant(RESET_BACKUP),
      todayWeightKg: 99.4,
      estimatedDays: 0,
    },
  });
}

async function writeEverything(prisma: PrismaClient): Promise<void> {
  await writeSyncs(prisma);
  await writeGarminRecords(prisma);
  await writeDayAndFreshStart(prisma);
}

async function importExactRows(databaseUrl: string): Promise<void> {
  await rowsInUtc(
    databaseUrl,
    `INSERT INTO garmin_sleep (date, start_utc, end_utc, raw_payload, fetched_at, updated_at) VALUES ($1::date, $2::timestamptz, $3::timestamptz, $4::jsonb, $5::timestamptz, $5::timestamptz)`,
    [
      IMPORTED_SLEEP.date,
      IMPORTED_SLEEP.start,
      IMPORTED_SLEEP.end,
      JSON.stringify(sleepPayload(IMPORTED_SLEEP)),
      "2026-11-13T16:20:00.000Z",
    ],
  );
  await rowsInUtc(
    databaseUrl,
    `INSERT INTO garmin_sync (trigger, started_at, range_from, range_to, outcome, error_code) VALUES ('manual', $1::timestamptz, '2026-01-01', '2026-01-02', 'succeeded', 'imported')`,
    [IMPORTED_SYNC],
  );
  await rowsInUtc(
    databaseUrl,
    `INSERT INTO files_quick_access (path, position) VALUES ('written by the database', 0)`,
  );
}

async function storedSyncs(databaseUrl: string): Promise<Map<string, string>> {
  const rows = await rowsInUtc<{ label: string; stored: Date }>(
    databaseUrl,
    "SELECT error_code AS label, started_at AS stored FROM garmin_sync ORDER BY id",
  );
  return new Map(rows.map((row) => [row.label, row.stored.toISOString()]));
}

async function syncsReadBy(prisma: PrismaClient): Promise<Map<string, string>> {
  const rows = await prisma.garminSync.findMany({ orderBy: { id: "asc" } });
  return new Map(
    rows.map((row) => [row.errorCode ?? "", row.startedAt.toISOString()]),
  );
}

interface OtherReads {
  readonly drink: string;
  readonly reset: string;
  readonly performed: string;
  readonly backup: string;
  readonly quickAccess: string;
}

async function othersReadBy(prisma: PrismaClient): Promise<OtherReads> {
  const drink = await prisma.drinkTime.findFirstOrThrow();
  const tracking = await prisma.trackingStart.findFirstOrThrow();
  const freshStart = await prisma.freshStart.findFirstOrThrow();
  const quickAccess = await prisma.filesQuickAccess.findFirstOrThrow();
  return {
    drink: drink.drunkAt.toISOString(),
    reset: tracking.resetAt?.toISOString() ?? "",
    performed: freshStart.performedAt.toISOString(),
    backup: freshStart.backupCreatedAt.toISOString(),
    quickAccess: quickAccess.createdAt.toISOString(),
  };
}

interface StoredSleep {
  readonly date: string;
  readonly start: Date;
  readonly end: Date;
}

async function storedSleeps(databaseUrl: string): Promise<StoredSleep[]> {
  return rowsInUtc<StoredSleep>(
    databaseUrl,
    `SELECT date::text AS date, start_utc AS start, end_utc AS "end" FROM garmin_sleep ORDER BY date`,
  );
}

async function calendarValues(databaseUrl: string): Promise<unknown[]> {
  return [
    await rowsInUtc(
      databaseUrl,
      "SELECT date::text, start_local::text, end_local::text FROM garmin_sleep ORDER BY date",
    ),
    await rowsInUtc(
      databaseUrl,
      "SELECT activity_id::text, local_date::text, start_local::text FROM garmin_activity ORDER BY activity_id",
    ),
    await rowsInUtc(
      databaseUrl,
      "SELECT range_from::text, range_to::text FROM garmin_sync ORDER BY id",
    ),
    await rowsInUtc(databaseUrl, "SELECT day_date::text FROM drink_time"),
    await rowsInUtc(databaseUrl, "SELECT start_date::text FROM tracking_start"),
    await rowsInUtc(databaseUrl, "SELECT start_date::text FROM fresh_start"),
  ];
}

async function recordOf(databaseUrl: string): Promise<
  {
    outcome: string;
    session_time_zone: string;
    database_time_zone: string | null;
    sessions_ended: number | null;
    values_changed: unknown;
    decided_at: Date;
  }[]
> {
  return rowsInUtc(
    databaseUrl,
    "SELECT outcome, session_time_zone, database_time_zone, sessions_ended, values_changed, decided_at FROM instant_correction",
  );
}

async function settle(
  databaseUrl: string,
  said: string[] = [],
  createdByThisVersion = false,
): Promise<InstantsSettlement> {
  return settleInstants({
    databaseUrl,
    createdByThisVersion,
    say: (line) => {
      said.push(line);
    },
  });
}

async function waitingSession(databaseUrl: string): Promise<{
  readonly client: Client;
  readonly wasEnded: () => boolean;
}> {
  const client = new Client({ connectionString: databaseUrl });
  let ended = false;
  client.on("error", () => {
    ended = true;
  });
  await client.connect();
  return { client, wasEnded: () => ended };
}

async function stillAnswers(client: Client): Promise<boolean> {
  try {
    await client.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

function hashesWithoutRecord(
  hashes: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(hashes).filter(([table]) => table !== "instant_correction"),
  );
}

beforeAll(async () => {
  for (const name of SCRATCH_DATABASES) {
    await dropScratchDatabase(name);
  }
  await applyMigrations(await createScratchDatabase(TEMPLATE));
}, SETUP_LIMIT_MS);

afterAll(async () => {
  for (const name of SCRATCH_DATABASES) {
    await dropScratchDatabase(name);
  }
}, SETUP_LIMIT_MS);

describe("the inventory of instants against the database", () => {
  it(
    "gives a rule to every column that holds an instant, and names none that is absent",
    async () => {
      const columns = await rowsInUtc<InstantColumn>(
        scratchDatabaseUrl(TEMPLATE),
        `SELECT table_name AS "table", column_name AS "column" FROM information_schema.columns WHERE table_schema = 'public' AND data_type = 'timestamp with time zone'`,
      );
      expect(inventoryDifference(columns)).toEqual({
        unclassified: [],
        missing: [],
      });
    },
    TEST_LIMIT_MS,
  );
});

describe("a database whose sessions ran in Europe/Brussels", () => {
  let databaseUrl = "";
  let syncsReadBefore = new Map<string, string>();
  let othersReadBefore: OtherReads | null = null;
  let calendarValuesBefore: unknown[] = [];
  let migrationsBefore = "";
  let quickAccessStoredBefore = "";
  let settlement: InstantsSettlement | null = null;
  let waitingWasEnded = false;
  let waitingStillAnswered = true;
  const said: string[] = [];

  beforeAll(async () => {
    databaseUrl = await createScratchDatabase(SHIFTED, {
      template: TEMPLATE,
      sessionTimeZone: BRUSSELS,
    });
    const before = clientOfVersionBefore(databaseUrl);
    try {
      await writeEverything(before);
      await importExactRows(databaseUrl);
      syncsReadBefore = await syncsReadBy(before);
      othersReadBefore = await othersReadBy(before);
    } finally {
      await before.$disconnect();
    }
  }, SETUP_LIMIT_MS);

  it(
    "held its instants one hour early in winter time and two in summer time, and read them back as sent",
    async () => {
      const stored = await storedSyncs(databaseUrl);
      for (const [label, sent] of INSTANTS) {
        expect([label, stored.get(label)]).toEqual([
          label,
          laterBy(sent, -(STORED_EARLY_BY_HOURS[label] ?? 0)),
        ]);
        expect([label, syncsReadBefore.get(label)]).toEqual([
          label,
          READ_ONE_HOUR_LATE.has(label) ? laterBy(sent, 1) : sent,
        ]);
      }
      expect(await unaskedSessionZone(databaseUrl)).toBe(BRUSSELS);
    },
    TEST_LIMIT_MS,
  );

  it(
    "read one hour late what the database wrote itself and what was imported exact",
    () => {
      expect(syncsReadBefore.get("imported")).toBe(laterBy(IMPORTED_SYNC, 1));
    },
    TEST_LIMIT_MS,
  );

  it(
    "is corrected once, in one transaction, and says so",
    async () => {
      calendarValuesBefore = await calendarValues(databaseUrl);
      migrationsBefore =
        (await tableHashes(databaseUrl))["_prisma_migrations"] ?? "";
      const [quickAccess] = await rowsInUtc<{ created_at: Date }>(
        databaseUrl,
        "SELECT created_at FROM files_quick_access",
      );
      quickAccessStoredBefore = quickAccess?.created_at.toISOString() ?? "";
      const waiting = await waitingSession(databaseUrl);
      settlement = await settle(databaseUrl, said);
      waitingStillAnswered = await stillAnswers(waiting.client);
      waitingWasEnded = waiting.wasEnded() || !waitingStillAnswered;
      await waiting.client.end().catch(() => undefined);
      expect(settlement.outcome).toBe("corrected");
      expect(settlement.settledBefore).toBe(false);
      expect(settlement.sessionTimeZone).toBe(BRUSSELS);
      expect(said[0]).toBe(
        "Instants: sessions that ask for no time zone run in Europe/Brussels on this database, so the instants stored through them are corrected once.",
      );
      expect(said).toContain(
        "Instants: drink_time.drunk_at: 1 value(s) changed.",
      );
      expect(said).toContain(
        "Instants: garmin_sleep.start_utc: 3 value(s) changed from the Garmin payload, 1 already exact, 1 without the payload field changed as read.",
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "holds every instant written through those sessions exactly, in winter, in summer and in the repeated hour",
    async () => {
      const stored = await storedSyncs(databaseUrl);
      for (const [label, sent] of INSTANTS) {
        expect([label, stored.get(label)]).toEqual([
          label,
          READ_ONE_HOUR_LATE.has(label) ? laterBy(sent, 1) : sent,
        ]);
      }
      const [drink] = await rowsInUtc<{ drunk_at: Date }>(
        databaseUrl,
        "SELECT drunk_at FROM drink_time",
      );
      expect(drink?.drunk_at.toISOString()).toBe(DRINK);
      const [freshStart] = await rowsInUtc<{
        performed_at: Date;
        backup_created_at: Date;
      }>(
        databaseUrl,
        "SELECT performed_at, backup_created_at FROM fresh_start",
      );
      expect(freshStart?.performed_at.toISOString()).toBe(RESET);
      expect(freshStart?.backup_created_at.toISOString()).toBe(RESET_BACKUP);
      const [tracking] = await rowsInUtc<{ reset_at: Date }>(
        databaseUrl,
        "SELECT reset_at FROM tracking_start",
      );
      expect(tracking?.reset_at.toISOString()).toBe(RESET);
    },
    TEST_LIMIT_MS,
  );

  it(
    "holds every Garmin instant as its payload says, also inside the skipped hour and for a row that was already exact",
    async () => {
      const sleeps = await storedSleeps(databaseUrl);
      expect(
        sleeps.map((sleep) => [
          sleep.date,
          sleep.start.toISOString(),
          sleep.end.toISOString(),
        ]),
      ).toEqual(
        [...SLEEPS, IMPORTED_SLEEP]
          .map((sleep) => [sleep.date, sleep.start, sleep.end])
          .sort(([left = ""], [right = ""]) => left.localeCompare(right)),
      );
      const activities = await rowsInUtc<{ start_utc: Date }>(
        databaseUrl,
        "SELECT start_utc FROM garmin_activity ORDER BY activity_id",
      );
      expect(
        activities.map((activity) => activity.start_utc.toISOString()),
      ).toEqual([RUN_START, WALK_START]);
    },
    TEST_LIMIT_MS,
  );

  it(
    "keeps as it was read what the database wrote itself and what was imported exact",
    async () => {
      const stored = await storedSyncs(databaseUrl);
      expect(stored.get("imported")).toBe(laterBy(IMPORTED_SYNC, 1));
      const [quickAccess] = await rowsInUtc<{ created_at: Date }>(
        databaseUrl,
        "SELECT created_at FROM files_quick_access",
      );
      expect(quickAccess?.created_at.toISOString()).toBe(
        laterBy(quickAccessStoredBefore, 1),
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "reads through this version exactly what the version before read",
    async () => {
      const prisma = createPrismaClient(databaseUrl);
      try {
        expect(await syncsReadBy(prisma)).toEqual(syncsReadBefore);
        expect(await othersReadBy(prisma)).toEqual(othersReadBefore);
      } finally {
        await prisma.$disconnect();
      }
    },
    TEST_LIMIT_MS,
  );

  it(
    "leaves calendar days, local wall times and the migration history as they were",
    async () => {
      expect(await calendarValues(databaseUrl)).toEqual(calendarValuesBefore);
      expect((await tableHashes(databaseUrl))["_prisma_migrations"]).toBe(
        migrationsBefore,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "gives the database UTC as its own default and ends the sessions opened before",
    async () => {
      expect(waitingWasEnded).toBe(true);
      expect(waitingStillAnswered).toBe(false);
      expect(await unaskedSessionZone(databaseUrl)).toBe("UTC");
      expect(settlement?.sessionsEnded).toBeGreaterThanOrEqual(1);
    },
    TEST_LIMIT_MS,
  );

  it(
    "records the decision, the counts per column and what it did to the database",
    async () => {
      const [record, ...others] = await recordOf(databaseUrl);
      expect(others).toEqual([]);
      expect(record).toMatchObject({
        outcome: "corrected",
        session_time_zone: BRUSSELS,
        database_time_zone: "UTC",
        sessions_ended: settlement?.sessionsEnded,
      });
      expect(record?.values_changed).toEqual(settlement?.counts);
      expect(
        Math.abs((record?.decided_at.getTime() ?? 0) - Date.now()),
      ).toBeLessThan(5 * 60 * 1000);
      expect(settlement?.counts).toMatchObject({
        "garmin_sync.started_at": { changed: INSTANTS.length + 1 },
        "garmin_sync.finished_at": { changed: 0 },
        "garmin_sleep.start_utc": { changed: 3, alreadyExact: 1, asRead: 1 },
        "garmin_sleep.end_utc": { changed: 3, alreadyExact: 1, asRead: 1 },
        "garmin_activity.start_utc": { changed: 2, alreadyExact: 0, asRead: 0 },
        "garmin_sleep.fetched_at": { changed: SLEEPS.length + 1 },
        "drink_time.drunk_at": { changed: 1 },
        "fresh_start.performed_at": { changed: 1 },
        "fresh_start.backup_created_at": { changed: 1 },
        "tracking_start.reset_at": { changed: 1 },
        "files_quick_access.created_at": { changed: 1 },
      });
      expect(Object.keys(settlement?.counts ?? {})).toHaveLength(69);
    },
    TEST_LIMIT_MS,
  );

  it(
    "changes nothing when it runs again",
    async () => {
      const before = await tableHashes(databaseUrl);
      const again: string[] = [];
      const second = await settle(databaseUrl, again);
      expect(second.settledBefore).toBe(true);
      expect(second.outcome).toBe("corrected");
      expect(second.counts).toEqual(settlement?.counts);
      expect(again).toHaveLength(1);
      expect(again[0]).toMatch(
        /^Instants: already corrected on .+; nothing to do\.$/,
      );
      expect(await tableHashes(databaseUrl)).toEqual(before);
    },
    TEST_LIMIT_MS,
  );
});

describe("a corrected database that was restored since", () => {
  it(
    "gets UTC back as its own default at the next start, and nothing else changes",
    async () => {
      const databaseUrl = scratchDatabaseUrl(SHIFTED);
      await rowsInUtc(
        databaseUrl,
        `ALTER DATABASE "${SHIFTED}" SET timezone TO '${BRUSSELS}'`,
      );
      expect(await unaskedSessionZone(databaseUrl)).toBe(BRUSSELS);
      const before = await tableHashes(databaseUrl);
      const said: string[] = [];
      const settlement = await settle(databaseUrl, said);
      expect(settlement.settledBefore).toBe(true);
      expect(said).toHaveLength(2);
      expect(said[0]).toBe(
        "Instants: this database was restored or copied since its correction and had Europe/Brussels as its default time zone again; it is UTC again.",
      );
      expect(await unaskedSessionZone(databaseUrl)).toBe("UTC");
      expect(await tableHashes(databaseUrl)).toEqual(before);
    },
    TEST_LIMIT_MS,
  );
});

describe("a database that was always in UTC", () => {
  let databaseUrl = "";

  beforeAll(async () => {
    databaseUrl = await createScratchDatabase(ALWAYS_UTC, {
      template: TEMPLATE,
    });
    const before = clientOfVersionBefore(databaseUrl);
    try {
      await writeEverything(before);
      await importExactRows(databaseUrl);
    } finally {
      await before.$disconnect();
    }
  }, SETUP_LIMIT_MS);

  it(
    "is left unchanged: only the decision is recorded",
    async () => {
      const zoneBefore = await unaskedSessionZone(databaseUrl);
      const before = await tableHashes(databaseUrl);
      const waiting = await waitingSession(databaseUrl);
      const said: string[] = [];
      const settlement = await settle(databaseUrl, said);
      expect(await stillAnswers(waiting.client)).toBe(true);
      expect(waiting.wasEnded()).toBe(false);
      await waiting.client.end();
      expect(settlement).toEqual({
        outcome: "not_needed",
        settledBefore: false,
        sessionTimeZone: zoneBefore,
        counts: {},
        sessionsEnded: null,
      });
      expect(said).toEqual([
        `Instants: sessions of this database have always run in UTC (${zoneBefore}), so its instants are exact; nothing was changed.`,
      ]);
      const after = await tableHashes(databaseUrl);
      expect(hashesWithoutRecord(after)).toEqual(hashesWithoutRecord(before));
      expect(Object.keys(after)).toEqual(Object.keys(before));
      expect(await unaskedSessionZone(databaseUrl)).toBe(zoneBefore);
      expect(await recordOf(databaseUrl)).toMatchObject([
        {
          outcome: "not_needed",
          session_time_zone: zoneBefore,
          database_time_zone: null,
          sessions_ended: null,
          values_changed: {},
        },
      ]);
    },
    TEST_LIMIT_MS,
  );

  it(
    "changes nothing when it runs again",
    async () => {
      const before = await tableHashes(databaseUrl);
      const said: string[] = [];
      const second = await settle(databaseUrl, said);
      expect(second.settledBefore).toBe(true);
      expect(second.outcome).toBe("not_needed");
      expect(said[0]).toMatch(/^Instants: found exact on .+; nothing to do\.$/);
      expect(await tableHashes(databaseUrl)).toEqual(before);
    },
    TEST_LIMIT_MS,
  );
});

describe("this version on either kind of server", () => {
  async function expectExactInstants(databaseUrl: string): Promise<void> {
    const prisma = createPrismaClient(databaseUrl);
    try {
      await writeSyncs(prisma);
      const stored = await storedSyncs(databaseUrl);
      const read = await syncsReadBy(prisma);
      for (const [label, sent] of INSTANTS) {
        expect([label, stored.get(label)]).toEqual([label, sent]);
        expect([label, read.get(label)]).toEqual([label, sent]);
      }
      await rowsInUtc(
        databaseUrl,
        `INSERT INTO files_quick_access (path, position) VALUES ('written by the database', 0)`,
      );
      const [written] = await rowsInUtc<{ created_at: Date; clock: Date }>(
        databaseUrl,
        "SELECT created_at, clock_timestamp() AS clock FROM files_quick_access",
      );
      const quickAccess = await prisma.filesQuickAccess.findFirstOrThrow();
      expect(quickAccess.createdAt.toISOString()).toBe(
        written?.created_at.toISOString(),
      );
      const [now] = await prisma.$queryRawUnsafe<{ now: Date }[]>(
        "SELECT now() AS now",
      );
      expect(
        Math.abs((now?.now.getTime() ?? 0) - (written?.clock.getTime() ?? 0)),
      ).toBeLessThan(60 * 1000);
      await prisma.dayLog.create({ data: { date: instant("2026-11-20") } });
      const firstHourOfTheLogDay = "2026-11-20T04:30:00.000Z";
      await prisma.drinkTime.create({
        data: {
          dayDate: instant("2026-11-20"),
          type: "beer",
          position: 0,
          drunkAt: instant(firstHourOfTheLogDay),
        },
      });
      const drink = await prisma.drinkTime.findFirstOrThrow();
      expect(drink.drunkAt.toISOString()).toBe(firstHourOfTheLogDay);
    } finally {
      await prisma.$disconnect();
    }
  }

  it(
    "stores and reads instants exactly where sessions would run in Europe/Brussels, also in the skipped and repeated hours and for what the database writes itself",
    async () => {
      const databaseUrl = await createScratchDatabase(FIXED_ON_BRUSSELS, {
        template: TEMPLATE,
        sessionTimeZone: BRUSSELS,
      });
      expect(await unaskedSessionZone(databaseUrl)).toBe(BRUSSELS);
      expect(await unaskedSessionZone(withUtcSession(databaseUrl))).toBe("UTC");
      await expectExactInstants(databaseUrl);
    },
    TEST_LIMIT_MS,
  );

  it(
    "stores and reads instants exactly where sessions run in UTC",
    async () => {
      const databaseUrl = await createScratchDatabase(FIXED_ON_BRUSSELS, {
        template: TEMPLATE,
      });
      await expectExactInstants(databaseUrl);
    },
    TEST_LIMIT_MS,
  );

  it(
    "records a database it created itself as exact, whatever the server",
    async () => {
      const databaseUrl = await createScratchDatabase(FIXED_ON_BRUSSELS, {
        template: TEMPLATE,
        sessionTimeZone: BRUSSELS,
      });
      const before = await tableHashes(databaseUrl);
      const said: string[] = [];
      const settlement = await settle(databaseUrl, said, true);
      expect(settlement.outcome).toBe("not_needed");
      expect(said).toEqual([
        "Instants: this database was created by this version, whose sessions run in UTC; nothing to correct.",
      ]);
      expect(hashesWithoutRecord(await tableHashes(databaseUrl))).toEqual(
        hashesWithoutRecord(before),
      );
      expect(await unaskedSessionZone(databaseUrl)).toBe(BRUSSELS);
    },
    TEST_LIMIT_MS,
  );
});

describe("a doubt about the state of a database", () => {
  async function expectDoubt(
    databaseUrl: string,
    reason: RegExp,
  ): Promise<void> {
    const before = await tableHashes(databaseUrl);
    const zoneBefore = await unaskedSessionZone(databaseUrl);
    const waiting = await waitingSession(databaseUrl);
    const failure = await settle(databaseUrl).then(
      () => null,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(InstantsDoubt);
    expect(failure instanceof Error ? failure.message : "").toMatch(reason);
    expect(await stillAnswers(waiting.client)).toBe(true);
    await waiting.client.end();
    expect(await tableHashes(databaseUrl)).toEqual(before);
    expect(await unaskedSessionZone(databaseUrl)).toBe(zoneBefore);
  }

  async function shiftedDatabase(): Promise<string> {
    const databaseUrl = await createScratchDatabase(DOUBT, {
      template: TEMPLATE,
      sessionTimeZone: BRUSSELS,
    });
    const before = clientOfVersionBefore(databaseUrl);
    try {
      await writeEverything(before);
    } finally {
      await before.$disconnect();
    }
    return databaseUrl;
  }

  it(
    "stops for a time zone that is neither UTC nor Europe/Brussels",
    async () => {
      const databaseUrl = await createScratchDatabase(DOUBT, {
        template: TEMPLATE,
        sessionTimeZone: "America/New_York",
      });
      await expectDoubt(
        databaseUrl,
        /nothing was changed: sessions that ask for no time zone run in America\/New_York on this database, and the correction only knows UTC and Europe\/Brussels\.$/,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "stops when a Garmin instant differs from its payload by something else than 0, 1 or 2 hours",
    async () => {
      const databaseUrl = await shiftedDatabase();
      await rowsInUtc(
        databaseUrl,
        `UPDATE garmin_sleep SET start_utc = start_utc - INTERVAL '3 hours' WHERE date = '2026-07-15'`,
      );
      await expectDoubt(
        databaseUrl,
        /1 value\(s\) of garmin_sleep\.start_utc differ from their Garmin payload by something else than 0, 1 or 2 hours\. For example date 2026-07-15:/,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "stops when the backup of a fresh start does not carry the offset of the sessions",
    async () => {
      const databaseUrl = await shiftedDatabase();
      await rowsInUtc(
        databaseUrl,
        `UPDATE fresh_start SET backup_created_at = $1::timestamptz`,
        [RESET_BACKUP],
      );
      await expectDoubt(
        databaseUrl,
        /the fresh start 1 holds 2026-11-28T00:04:41\.000Z as the time of its backup, whose name says 2026-11-27T23:04:41\.000Z\.$/,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "stops for an instant column this version does not know",
    async () => {
      const databaseUrl = await shiftedDatabase();
      await rowsInUtc(
        databaseUrl,
        "ALTER TABLE person ADD COLUMN seen_at TIMESTAMPTZ(3)",
      );
      await expectDoubt(
        databaseUrl,
        /the database holds instants this version does not know: person\.seen_at\.$/,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "stops where sessions run in UTC and a Garmin instant is earlier than its payload",
    async () => {
      const databaseUrl = await createScratchDatabase(DOUBT, {
        template: TEMPLATE,
      });
      const before = clientOfVersionBefore(databaseUrl);
      try {
        await writeEverything(before);
      } finally {
        await before.$disconnect();
      }
      await rowsInUtc(
        databaseUrl,
        `UPDATE garmin_sleep SET end_utc = end_utc - INTERVAL '2 hours' WHERE date = '2026-07-15'`,
      );
      await expectDoubt(
        databaseUrl,
        /sessions of this database run in UTC, yet 1 value\(s\) of garmin_sleep\.end_utc are earlier than their Garmin payload\.$/,
      );
    },
    TEST_LIMIT_MS,
  );

  it(
    "stops when the migrations of this version were not applied",
    async () => {
      const databaseUrl = await createScratchDatabase(EMPTY);
      await expectDoubt(
        databaseUrl,
        /the table instant_correction is missing, so the migrations of this version were not applied\.$/,
      );
    },
    TEST_LIMIT_MS,
  );
});
