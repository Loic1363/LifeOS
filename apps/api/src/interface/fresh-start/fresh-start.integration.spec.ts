import { PrismaPlanRepository } from "../../infrastructure/database/prisma-plan-repository.js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { DemoDataSeeding } from "../../application/demo/demo-data-seeding.js";
import { generateDemoData } from "../../application/demo/generate-demo-data.js";
import type { ResetPlan } from "../../application/fresh-start/fresh-start-repository.js";
import { RunMilestones } from "../../application/milestones/run-milestones.js";
import { NO_PLANS } from "../../application/plans/current-plan-timelines.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { emptyDayLog } from "../../domain/day/day-log.js";
import {
  RESET_CATEGORIES,
  type ResetCategory,
} from "../../domain/fresh-start/reset-categories.js";
import { completeWeights } from "../../domain/weight/weight-completion.js";
import {
  TABLE_FATES,
  tablesEmptiedBy,
  tablesWithFate,
} from "../../infrastructure/database/fresh-start-tables.js";
import { PrismaBookRepository } from "../../infrastructure/database/prisma-book-repository.js";
import { PrismaCalendarEventRepository } from "../../infrastructure/database/prisma-calendar-event-repository.js";
import { PrismaCalendarRepository } from "../../infrastructure/database/prisma-calendar-repository.js";
import { PrismaDayLogRepository } from "../../infrastructure/database/prisma-day-log-repository.js";
import { PrismaFreshStartRepository } from "../../infrastructure/database/prisma-fresh-start-repository.js";
import { PrismaGarminRecordRepository } from "../../infrastructure/database/prisma-garmin-record-repository.js";
import { PrismaGarminSyncLog } from "../../infrastructure/database/prisma-garmin-sync-log.js";
import { PrismaGoalsRepository } from "../../infrastructure/database/prisma-goals-repository.js";
import { PrismaGymRepository } from "../../infrastructure/database/prisma-gym-repository.js";
import { PrismaMilestonesRepository } from "../../infrastructure/database/prisma-milestones-repository.js";
import { PrismaPeopleRepository } from "../../infrastructure/database/prisma-people-repository.js";
import { PrismaProfileRepository } from "../../infrastructure/database/prisma-profile-repository.js";
import { PrismaRewardsRepository } from "../../infrastructure/database/prisma-rewards-repository.js";
import { PrismaSeriesRepository } from "../../infrastructure/database/prisma-series-repository.js";
import { PrismaSettingsRepository } from "../../infrastructure/database/prisma-settings-repository.js";
import { PrismaVideoRepository } from "../../infrastructure/database/prisma-video-repository.js";
import { PrismaVocabularyRepository } from "../../infrastructure/database/prisma-vocabulary-repository.js";
import { loadCatalogueFile } from "../../infrastructure/milestones/catalogue-file.js";
import { loadMissionCatalogueFile } from "../../infrastructure/milestones/mission-catalogue-file.js";
import { loadMilestonesConfiguration } from "../configuration/milestones-configuration.js";

const prisma = createTestPrismaClient();
const repository = new PrismaFreshStartRepository(prisma);
const dayLogs = new PrismaDayLogRepository(prisma);
const people = new PrismaPeopleRepository(prisma);

const SEEDED_ON = unsafeCalendarDate(2026, 11, 15);
const SEEDED_AT = new Date("2026-11-15T18:00:00Z");
const TODAY = unsafeCalendarDate(2026, 11, 27);
const PERFORMED_AT = new Date("2026-11-27T21:10:04.000Z");
const TODAY_WEIGHT_KG = 99.4;
const SNAPSHOT_SCHEMA = "fresh_start_before";
const SEEDING_TIMEOUT_MS = 240_000;
const BACKUP = {
  name: "lifeos-2026-11-27T21-10-00Z-pre-reset",
  createdAt: new Date("2026-11-27T21:10:00.000Z"),
};

interface Fingerprint {
  readonly rows: number;
  readonly hash: string;
}

type Fingerprints = Readonly<Record<string, Fingerprint>>;

async function tableNames(): Promise<readonly string[]> {
  const rows = await prisma.$queryRawUnsafe<{ table_name: string }[]>(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`,
  );
  return rows.map((row) => row.table_name);
}

async function fingerprintOf(table: string): Promise<Fingerprint> {
  const [row] = await prisma.$queryRawUnsafe<Fingerprint[]>(
    `SELECT count(*)::int AS rows, md5(coalesce(string_agg(line, E'\\n' ORDER BY line), '')) AS hash FROM (SELECT t::text AS line FROM "${table}" t) lines`,
  );
  if (row === undefined) {
    throw new Error(`no fingerprint for ${table}`);
  }
  return row;
}

async function fingerprints(): Promise<Fingerprints> {
  const entries: [string, Fingerprint][] = [];
  for (const table of await tableNames()) {
    entries.push([table, await fingerprintOf(table)]);
  }
  return Object.fromEntries(entries);
}

async function column<T>(sql: string): Promise<readonly T[]> {
  const rows = await prisma.$queryRawUnsafe<Record<string, T>[]>(sql);
  return rows.flatMap((row) => Object.values(row));
}

async function keepSnapshot(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `DROP SCHEMA IF EXISTS "${SNAPSHOT_SCHEMA}" CASCADE`,
  );
  await prisma.$executeRawUnsafe(`CREATE SCHEMA "${SNAPSHOT_SCHEMA}"`);
  for (const table of await tableNames()) {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE "${SNAPSHOT_SCHEMA}"."${table}" AS TABLE public."${table}"`,
    );
  }
}

async function restoreSnapshot(): Promise<void> {
  const tables = (await tableNames()).filter(
    (table) => table !== "_prisma_migrations",
  );
  await prisma.$transaction(async (transaction) => {
    await transaction.$executeRawUnsafe(
      "SET LOCAL session_replication_role = replica",
    );
    await transaction.$executeRawUnsafe(
      `TRUNCATE TABLE ${tables.map((table) => `public."${table}"`).join(", ")}`,
    );
    for (const table of tables) {
      await transaction.$executeRawUnsafe(
        `INSERT INTO public."${table}" SELECT * FROM "${SNAPSHOT_SCHEMA}"."${table}"`,
      );
    }
  });
}

async function seedRealisticData(): Promise<void> {
  const clock = new FixedClock(SEEDED_AT);
  const milestones = new PrismaMilestonesRepository(prisma);
  const rewards = new PrismaRewardsRepository(prisma);
  const profile = new PrismaProfileRepository(prisma);
  const repositories = {
    dayLogs,
    garminRecords: new PrismaGarminRecordRepository(prisma),
    goals: new PrismaGoalsRepository(prisma),
    gym: new PrismaGymRepository(prisma),
    series: new PrismaSeriesRepository(prisma),
    books: new PrismaBookRepository(prisma),
    videos: new PrismaVideoRepository(prisma),
    vocabulary: new PrismaVocabularyRepository(prisma),
    plans: NO_PLANS,
  };
  await new DemoDataSeeding(
    dayLogs,
    repositories.goals,
    clock,
    repositories.garminRecords,
    new PrismaGarminSyncLog(prisma),
    new PrismaCalendarRepository(prisma),
    new PrismaCalendarEventRepository(prisma),
    repositories.series,
    repositories.books,
    repositories.videos,
    repositories.vocabulary,
    repositories.gym,
    milestones,
    rewards,
    new PrismaSettingsRepository(prisma),
    profile,
    new PrismaPlanRepository(prisma),
  ).replaceEverythingWith(generateDemoData(SEEDED_ON));
  const configuration = loadMilestonesConfiguration({});
  await new RunMilestones(
    repositories,
    milestones,
    loadCatalogueFile(configuration.catalogPath),
    clock,
    rewards,
    loadMissionCatalogueFile(configuration.missionsCatalogPath),
    profile,
  ).execute();
  await prisma.$executeRawUnsafe(
    `INSERT INTO "milestone_coin_shown" ("entry_id", "shown_at") SELECT "id", TIMESTAMPTZ '2026-11-15 19:00:00+00' FROM "milestone_coin_entry" ORDER BY "id" LIMIT 3`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "drink_time" ("day_date", "type", "position", "drunk_at") SELECT DISTINCT ON ("day_date") "day_date", "type", 0, ("day_date" + TIME '20:30') AT TIME ZONE 'Europe/Brussels' FROM "drink_serving" WHERE "type" = 'beer' ORDER BY "day_date" DESC LIMIT 5`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "learning_cover" ("media_type", "content") VALUES ('image/jpeg', decode('ffd8ffe000104a464946', 'hex'))`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE "learning_book" SET "cover_id" = (SELECT max("id") FROM "learning_cover") WHERE "id" = (SELECT min("id") FROM "learning_book")`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "learning_word_audio" ("media_type", "content") VALUES ('audio/ogg', decode('4f676753', 'hex'))`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE "learning_word" SET "audio_id" = (SELECT max("id") FROM "learning_word_audio") WHERE "id" = (SELECT min("id") FROM "learning_word")`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "garmin_sync" ("trigger", "started_at", "finished_at", "range_from", "range_to", "outcome") VALUES ('scheduled', TIMESTAMPTZ '2026-11-15 06:00:00+00', TIMESTAMPTZ '2026-11-15 06:00:20+00', DATE '2026-11-12', DATE '2026-11-15', 'succeeded')`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "statistics_chart" ("title", "type", "series", "period_days", "position") VALUES ('Sleep', 'stacked_bars', ARRAY['deepSleep', 'remSleep'], 30, 0)`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "profile_photo" ("media_type", "content") VALUES ('image/png', decode('89504e470d0a1a0a', 'hex'))`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE "profile" SET "photo_id" = (SELECT max("id") FROM "profile_photo"), "birth_date" = DATE '1990-04-12', "height_cm" = 182`,
  );
  await prisma.$executeRawUnsafe(
    `UPDATE "files_lock" SET "password_hash" = 'scrypt$kept$hash'`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "files_session" ("token_hash", "created_at", "expires_at") VALUES ('${"a".repeat(64)}', TIMESTAMPTZ '2026-11-15 10:00:00+00', TIMESTAMPTZ '2026-11-22 10:00:00+00')`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "files_lock_failure" ("client_address", "failures", "updated_at") VALUES ('192.168.1.40', 2, TIMESTAMPTZ '2026-11-15 10:00:00+00')`,
  );
  await prisma.$executeRawUnsafe(
    `INSERT INTO "files_quick_access" ("path", "position") VALUES ('Photos/2026', 0), ('Documents', 1)`,
  );
}

function planOf(
  categories: readonly ResetCategory[],
  changes: Partial<ResetPlan> = {},
): Promise<ResetPlan> {
  return repository.latestRealWeightBefore(TODAY).then((anchor) => ({
    performedAt: PERFORMED_AT,
    startDate: TODAY,
    categories,
    todayWeightKg: TODAY_WEIGHT_KG,
    estimates: completeWeights(anchor, {
      date: TODAY,
      weightKg: TODAY_WEIGHT_KG,
    }).estimates,
    backup: BACKUP,
    ...changes,
  }));
}

function expectUnchanged(
  after: Fingerprints,
  before: Fingerprints,
  tables: readonly string[],
): void {
  for (const table of tables) {
    expect(after[table], table).toEqual(before[table]);
  }
}

let before: Fingerprints;

beforeAll(async () => {
  await truncateAll(prisma);
  await seedRealisticData();
  await keepSnapshot();
  before = await fingerprints();
}, SEEDING_TIMEOUT_MS);

beforeEach(async () => {
  await restoreSnapshot();
});

afterAll(async () => {
  await prisma.$executeRawUnsafe(
    `DROP SCHEMA IF EXISTS "${SNAPSHOT_SCHEMA}" CASCADE`,
  );
  await truncateAll(prisma);
  await prisma.$disconnect();
});

describe("the inventory of the tables", () => {
  it("gives a fate to every table of the database, and names no table that does not exist", async () => {
    expect(Object.keys(TABLE_FATES).sort()).toEqual(
      [...(await tableNames())].sort(),
    );
  });

  it("starts from a realistic copy: every table holds rows, but the log of fresh starts and the record of the instants", () => {
    for (const table of Object.keys(TABLE_FATES)) {
      if (table === "fresh_start" || table === "instant_correction") {
        expect(before[table]?.rows, table).toBe(0);
      } else {
        expect(before[table]?.rows, table).toBeGreaterThan(0);
      }
    }
  });

  it("restores the same bytes before each test", async () => {
    expect(await fingerprints()).toEqual(before);
  });
});

describe("a reset of every category", () => {
  it("leaves every kept table unchanged, rows and contents", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));

    const after = await fingerprints();
    const kept = tablesWithFate("kept");

    expect(kept).toHaveLength(33);
    expectUnchanged(after, before, kept);
  });

  it("empties every table of the six categories", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));

    const after = await fingerprints();
    const emptied = tablesWithFate("emptied");

    expect(emptied).toHaveLength(14);
    for (const table of emptied) {
      expect(after[table]?.rows, table).toBe(0);
    }
  });

  it("restarts the missions the day after and grants nothing for the history", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));

    const rewards = await new PrismaRewardsRepository(prisma).load();

    expect(formatCalendarDate(rewards.missionsStart ?? SEEDED_ON)).toBe(
      "2026-11-28",
    );
    expect(rewards).toMatchObject({
      coinEntries: [],
      missions: [],
      historyGranted: true,
    });
  });

  it("keeps every recorded weight, clears the other fields and drops the days left empty", async () => {
    const weightsBefore = await column<string>(
      `SELECT "date"::text || ' ' || "weight_kg"::text AS line FROM "day_log" WHERE "weight_kg" IS NOT NULL ORDER BY "date"`,
    );
    const daysBefore = await column<number>(
      `SELECT count(*)::int AS days FROM "day_log"`,
    );

    await repository.reset(await planOf(RESET_CATEGORIES));

    expect(
      await column<string>(
        `SELECT "date"::text || ' ' || "weight_kg"::text AS line FROM "day_log" WHERE NOT "weight_estimated" AND "date" < DATE '2026-11-27' ORDER BY "date"`,
      ),
    ).toEqual(weightsBefore);
    expect(
      await column<number>(
        `SELECT count(*)::int AS filled FROM "day_log" WHERE "mood" IS NOT NULL OR "energy" IS NOT NULL OR "memo" IS NOT NULL`,
      ),
    ).toEqual([0]);
    expect(
      await column<number>(
        `SELECT count(*)::int AS empty FROM "day_log" WHERE "weight_kg" IS NULL`,
      ),
    ).toEqual([0]);
    expect(daysBefore[0]).toBeGreaterThan(weightsBefore.length);
  });

  it("completes every missing weight day up to today's weight, marked as estimated", async () => {
    const plan = await planOf(RESET_CATEGORIES);

    const record = await repository.reset(plan);

    expect(record.estimatedDays).toBe(11);
    expect(
      await column<string>(
        `SELECT "date"::text AS day FROM "day_log" WHERE "weight_estimated" ORDER BY "date"`,
      ),
    ).toEqual(
      Array.from({ length: 11 }, (_, index) =>
        formatCalendarDate(addDays(SEEDED_ON, index + 1)),
      ),
    );
    expect(
      await column<string>(
        `SELECT "weight_kg"::text || ' ' || "weight_estimated"::text AS line FROM "day_log" WHERE "date" = DATE '2026-11-27'`,
      ),
    ).toEqual(["99.40 false"]);
    expect(await dayLogs.listWeights(addDays(SEEDED_ON, 1), TODAY)).toEqual([
      ...plan.estimates.map((estimate) => ({ ...estimate, estimated: true })),
      { date: TODAY, weightKg: TODAY_WEIGHT_KG, estimated: false },
    ]);
  });

  it("sets the tracking start date and records the reset with its backup", async () => {
    expect(await repository.load()).toBeNull();

    const record = await repository.reset(await planOf(RESET_CATEGORIES));

    expect(await repository.load()).toEqual({
      startDate: TODAY,
      resetAt: PERFORMED_AT,
      milestonesFrom: addDays(TODAY, 1),
    });
    expect(record).toEqual({
      performedAt: PERFORMED_AT,
      startDate: TODAY,
      categories: [...RESET_CATEGORIES],
      backup: BACKUP,
      todayWeightKg: TODAY_WEIGHT_KG,
      estimatedDays: 11,
    });
    expect(await repository.latestReset()).toEqual(record);
    expect(await repository.listResets()).toEqual([
      { startDate: TODAY, categories: [...RESET_CATEGORIES] },
    ]);
  });

  it("does not count the estimated days as logged days", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));

    const logged = (await dayLogs.listLoggedDates()).map(formatCalendarDate);

    expect(logged).toContain("2026-11-27");
    expect(logged).toContain("2026-11-15");
    expect(logged).not.toContain("2026-11-20");
  });
});

describe("a reset of one category", () => {
  it.each(RESET_CATEGORIES.filter((category) => category !== "daily"))(
    "%s: empties its tables and leaves the tables of the other categories unchanged",
    async (category) => {
      await repository.reset(await planOf([category]));

      const after = await fingerprints();
      const others = tablesWithFate("emptied").filter(
        (table) => !tablesEmptiedBy(category).includes(table),
      );

      for (const table of tablesEmptiedBy(category)) {
        expect(after[table]?.rows, table).toBe(0);
      }
      expectUnchanged(after, before, others);
      expectUnchanged(after, before, tablesWithFate("kept"));
    },
  );

  it("daily: clears mood, energy and memo and keeps drinks, outings, sessions and milestones", async () => {
    await repository.reset(await planOf(["daily"]));

    const after = await fingerprints();

    expect(
      await column<number>(
        `SELECT count(*)::int AS filled FROM "day_log" WHERE "mood" IS NOT NULL OR "energy" IS NOT NULL OR "memo" IS NOT NULL`,
      ),
    ).toEqual([0]);
    expectUnchanged(after, before, tablesWithFate("emptied"));
    expectUnchanged(after, before, ["milestone_reward_state"]);
    expectUnchanged(after, before, tablesWithFate("kept"));
  });

  it("no category: only sets the start date and completes the weights", async () => {
    await repository.reset(await planOf([]));

    const after = await fingerprints();

    expectUnchanged(after, before, tablesWithFate("emptied"));
    expectUnchanged(after, before, tablesWithFate("kept"));
    expect(await repository.load()).toMatchObject({
      startDate: TODAY,
      milestonesFrom: TODAY,
    });
    expect(after["day_log"]?.rows).toBe((before["day_log"]?.rows ?? 0) + 12);
  });
});

describe("a reset that fails", () => {
  it("leaves every table unchanged when its last step fails", async () => {
    const plan = await planOf(RESET_CATEGORIES, {
      backup: { ...BACKUP, name: `lifeos-${"x".repeat(90)}` },
    });

    await expect(repository.reset(plan)).rejects.toThrow();

    expect(await fingerprints()).toEqual(before);
  });

  it("leaves every table unchanged when a weight cannot be written, after the deletions", async () => {
    const plan = await planOf(RESET_CATEGORIES);
    const broken = {
      ...plan,
      estimates: [
        ...plan.estimates.slice(0, 5),
        { date: addDays(SEEDED_ON, 6), weightKg: 123456 },
      ],
    };

    await expect(repository.reset(broken)).rejects.toThrow();

    expect(await fingerprints()).toEqual(before);
    expect(await repository.load()).toBeNull();
  });

  it("leaves every table unchanged when a category is not one of the six", async () => {
    const plan = await planOf(RESET_CATEGORIES);
    const unknown = "weight" as ResetCategory;

    await expect(
      prisma.$transaction(async (transaction) => {
        await transaction.drinkServing.deleteMany();
        await transaction.freshStart.create({
          data: {
            performedAt: plan.performedAt,
            startDate: new Date("2026-11-27T00:00:00Z"),
            categories: [unknown],
            backupName: BACKUP.name,
            backupCreatedAt: BACKUP.createdAt,
            todayWeightKg: TODAY_WEIGHT_KG,
            estimatedDays: 0,
          },
        });
      }),
    ).rejects.toThrow();

    expect(await fingerprints()).toEqual(before);
  });
});

describe("after a reset", () => {
  it("lets a weight typed later replace an estimate", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));
    const day = addDays(SEEDED_ON, 4);

    await dayLogs.save({ ...emptyDayLog(day), weightKg: 100.9 });

    expect(await dayLogs.find(day)).toMatchObject({
      weightKg: 100.9,
      weightEstimated: false,
    });
    expect(await repository.latestRealWeightBefore(TODAY)).toEqual({
      date: day,
      weightKg: 100.9,
    });
  });

  it("re-estimates the estimated days at the next reset and never replaces a real weight", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));
    const realDay = addDays(SEEDED_ON, 4);
    await dayLogs.save({ ...emptyDayLog(realDay), weightKg: 100.9 });
    const later = addDays(TODAY, 3);
    const anchor = await repository.latestRealWeightBefore(later);

    await repository.reset({
      performedAt: new Date("2026-11-30T20:00:00Z"),
      startDate: later,
      categories: [],
      todayWeightKg: 98.8,
      estimates: completeWeights(anchor, { date: later, weightKg: 98.8 })
        .estimates,
      backup: {
        name: "lifeos-2026-11-30T19-59-50Z-pre-reset",
        createdAt: new Date("2026-11-30T19:59:50Z"),
      },
    });

    expect(await dayLogs.find(realDay)).toMatchObject({ weightKg: 100.9 });
    expect(await dayLogs.find(TODAY)).toMatchObject({
      weightKg: TODAY_WEIGHT_KG,
      weightEstimated: false,
    });
    expect(
      await column<string>(
        `SELECT "date"::text AS day FROM "day_log" WHERE "weight_estimated" AND "date" > DATE '2026-11-27' ORDER BY "date"`,
      ),
    ).toEqual(["2026-11-28", "2026-11-29"]);
    expect(
      (await repository.listResets()).map((reset) => reset.startDate),
    ).toEqual([TODAY, later]);
  });

  it("keeps the people named in outings, and a later save only forgets the people that day stopped naming", async () => {
    const known = (await people.list()).map((person) => person.name);
    expect(known.length).toBeGreaterThan(2);

    await repository.reset(await planOf(RESET_CATEGORIES));
    await dayLogs.save({ ...emptyDayLog(TODAY), mood: 4 });

    expect((await people.list()).map((person) => person.name)).toEqual(known);

    const outing = {
      description: "Dinner",
      startMinute: null,
      endMinute: null,
      people: ["Quitterie", known[0] ?? "Somebody"],
    };
    await dayLogs.save({ ...emptyDayLog(TODAY), outings: [outing] });
    await dayLogs.save({
      ...emptyDayLog(TODAY),
      outings: [{ ...outing, people: [known[0] ?? "Somebody"] }],
    });

    expect((await people.list()).map((person) => person.name).sort()).toEqual(
      [...known].sort(),
    );

    await dayLogs.remove(TODAY);

    expect((await people.list()).map((person) => person.name).sort()).toEqual(
      known.filter((name) => name !== known[0]).sort(),
    );
  });

  it("forgets every fresh start when the demo data is seeded again", async () => {
    await repository.reset(await planOf(RESET_CATEGORIES));

    await repository.forgetAll();

    expect(await repository.load()).toBeNull();
    expect(await repository.latestReset()).toBeNull();
    expect(
      await column<number>(
        `SELECT count(*)::int AS estimated FROM "day_log" WHERE "weight_estimated"`,
      ),
    ).toEqual([0]);
  });
});
