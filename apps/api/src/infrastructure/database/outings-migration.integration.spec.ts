import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "outings_check";
const EARLIER_MIGRATIONS = [
  "20261111200122_daily_log",
  "20261112145248_weight_plan_and_running_goal",
  "20261113150000_garmin_sync",
  "20261113210000_alcohol_goals",
  "20261114120000_calendar",
  "20261114140000_drink_time",
  "20261114180000_calendars_as_views",
  "20261114200000_learning",
  "20261114220000_vocabulary",
];
const MIGRATION = "20261115150000_outings_and_weekly_targets";
const EVENINGS_OUT =
  "SELECT date::text AS day, evening_description AS description, evening_start_minute AS start_minute, evening_end_minute AS end_minute FROM day_log WHERE evening_out IS TRUE ORDER BY date";
const OUTINGS =
  "SELECT day_date::text AS day, description, start_minute, end_minute FROM outing ORDER BY day_date, position";

const client = new Client({ connectionString: testDatabaseUrl() });

async function migrationSql(name: string): Promise<string> {
  return readFile(
    fileURLToPath(
      new URL(
        `../../../prisma/migrations/${name}/migration.sql`,
        import.meta.url,
      ),
    ),
    "utf8",
  );
}

async function rows(sql: string): Promise<readonly Record<string, unknown>[]> {
  return (await client.query<Record<string, unknown>>(sql)).rows;
}

async function column(sql: string): Promise<readonly unknown[]> {
  return (await rows(sql)).map((row) => Object.values(row)[0]);
}

async function buildEarlierSchema(): Promise<void> {
  await client.query(`DROP SCHEMA IF EXISTS "${SCRATCH_SCHEMA}" CASCADE`);
  await client.query(`CREATE SCHEMA "${SCRATCH_SCHEMA}"`);
  await client.query(`SET search_path TO "${SCRATCH_SCHEMA}"`);
  for (const name of EARLIER_MIGRATIONS) {
    await client.query(await migrationSql(name));
  }
}

async function migrate(): Promise<void> {
  await client.query(await migrationSql(MIGRATION));
}

async function logEvenings(): Promise<void> {
  await client.query(`
    INSERT INTO day_log (date, weight_kg, mood, memo, evening_out, evening_description, evening_start_minute, evening_end_minute, updated_at) VALUES
      ('2026-11-02', NULL, NULL, NULL, true, 'Dinner at Chez Marcel', 1170, 1380, CURRENT_TIMESTAMP),
      ('2026-11-06', 101.2, 4, NULL, true, 'Concert at La Grange Bleue', 1260, 1530, CURRENT_TIMESTAMP),
      ('2026-11-07', NULL, NULL, NULL, true, 'Board games at Maxime''s place', NULL, NULL, CURRENT_TIMESTAMP),
      ('2026-11-08', NULL, NULL, NULL, true, 'Football match at Café du Stade', 1230, NULL, CURRENT_TIMESTAMP),
      ('2026-11-09', NULL, 3, NULL, false, NULL, NULL, NULL, CURRENT_TIMESTAMP),
      ('2026-11-10', NULL, NULL, NULL, false, NULL, NULL, NULL, CURRENT_TIMESTAMP),
      ('2026-11-11', 100.9, NULL, 'Quiet day', NULL, NULL, NULL, NULL, CURRENT_TIMESTAMP),
      ('2026-11-12', NULL, NULL, NULL, false, NULL, NULL, NULL, CURRENT_TIMESTAMP)
  `);
  await client.query(`
    INSERT INTO drink_serving (day_date, position, type, size_ml, quantity, abv_percent) VALUES
      ('2026-11-12', 0, 'coffee', NULL, 2, NULL)
  `);
}

beforeAll(async () => {
  await client.connect();
});

beforeEach(async () => {
  await buildEarlierSchema();
});

afterAll(async () => {
  await client.query(`DROP SCHEMA IF EXISTS "${SCRATCH_SCHEMA}" CASCADE`);
  await client.end();
});

describe("the migration from the evening to outings", () => {
  it("turns every evening out into one outing of the same day, with the same description, start and end", async () => {
    await logEvenings();
    const before = await rows(EVENINGS_OUT);

    await migrate();

    expect(before).toHaveLength(4);
    expect(await rows(OUTINGS)).toEqual(before);
    expect(await rows(OUTINGS)).toEqual([
      {
        day: "2026-11-02",
        description: "Dinner at Chez Marcel",
        start_minute: 1170,
        end_minute: 1380,
      },
      {
        day: "2026-11-06",
        description: "Concert at La Grange Bleue",
        start_minute: 1260,
        end_minute: 1530,
      },
      {
        day: "2026-11-07",
        description: "Board games at Maxime's place",
        start_minute: null,
        end_minute: null,
      },
      {
        day: "2026-11-08",
        description: "Football match at Café du Stade",
        start_minute: 1230,
        end_minute: null,
      },
    ]);
  });

  it("places each converted outing first on its day, without people", async () => {
    await logEvenings();

    await migrate();

    expect(await column("SELECT DISTINCT position FROM outing")).toEqual([0]);
    expect(await column("SELECT count(*)::int FROM outing_person")).toEqual([
      0,
    ]);
    expect(await column("SELECT count(*)::int FROM person")).toEqual([0]);
  });

  it("drops the evenings spent in and keeps the rest of their day", async () => {
    await logEvenings();

    await migrate();

    expect(
      await rows(
        "SELECT date::text AS day, mood FROM day_log WHERE date IN ('2026-11-09', '2026-11-12') ORDER BY date",
      ),
    ).toEqual([
      { day: "2026-11-09", mood: 3 },
      { day: "2026-11-12", mood: null },
    ]);
    expect(
      await column(
        "SELECT count(*)::int FROM outing WHERE day_date IN ('2026-11-09', '2026-11-10', '2026-11-12')",
      ),
    ).toEqual([0]);
  });

  it("deletes a day that only held an evening spent in, and no other day", async () => {
    await logEvenings();

    await migrate();

    expect(
      await column("SELECT date::text FROM day_log ORDER BY date"),
    ).toEqual([
      "2026-11-02",
      "2026-11-06",
      "2026-11-07",
      "2026-11-08",
      "2026-11-09",
      "2026-11-11",
      "2026-11-12",
    ]);
  });

  it("leaves the other fields of the days untouched", async () => {
    await logEvenings();
    const facts =
      "SELECT date::text AS day, weight_kg::text AS weight, mood, memo FROM day_log WHERE date <> '2026-11-10' ORDER BY date";
    const before = await rows(facts);

    await migrate();

    expect(await rows(facts)).toEqual(before);
  });

  it("removes the evening columns and their constraints from the day", async () => {
    await migrate();

    expect(
      await column(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name = 'day_log' AND column_name LIKE 'evening%'`,
      ),
    ).toEqual([]);
    expect(
      await column(
        `SELECT conname FROM pg_constraint WHERE connamespace = '${SCRATCH_SCHEMA}'::regnamespace AND conname LIKE 'day_log_evening%'`,
      ),
    ).toEqual([]);
  });

  it("renames the calendar switch and keeps its value", async () => {
    await client.query(
      `INSERT INTO calendar (name, color, visible, position, includes_evenings_out, updated_at) VALUES ('Work', 'drinks', true, 1, false, CURRENT_TIMESTAMP)`,
    );

    await migrate();

    expect(
      await rows("SELECT name, includes_outings FROM calendar ORDER BY id"),
    ).toEqual([
      { name: "My calendar", includes_outings: true },
      { name: "Work", includes_outings: false },
    ]);
  });

  it("adds the four weekly targets to the goals, empty, and keeps the goals", async () => {
    await client.query(
      `INSERT INTO goals (id, weekly_drink_limit, weekly_alcohol_free_days, updated_at) VALUES (1, 7, 5, CURRENT_TIMESTAMP)`,
    );

    await migrate();

    expect(
      await rows(
        "SELECT weekly_drink_limit, weekly_alcohol_free_days, weekly_english_episodes, weekly_pages_read, weekly_new_senses, weekly_outings FROM goals",
      ),
    ).toEqual([
      {
        weekly_drink_limit: 7,
        weekly_alcohol_free_days: 5,
        weekly_english_episodes: null,
        weekly_pages_read: null,
        weekly_new_senses: null,
        weekly_outings: null,
      },
    ]);
  });

  it("applies to a database without any day", async () => {
    await migrate();

    expect(await column("SELECT count(*)::int FROM outing")).toEqual([0]);
  });

  it("lets a day hold several outings afterwards, and refuses two at the same position", async () => {
    await logEvenings();
    await migrate();

    await client.query(
      `INSERT INTO outing (day_date, position, description, start_minute, end_minute) VALUES ('2026-11-06', 1, 'Shopping at Rive Gauche', 780, 960)`,
    );

    expect(
      await column(
        "SELECT description FROM outing WHERE day_date = '2026-11-06' ORDER BY position",
      ),
    ).toEqual(["Concert at La Grange Bleue", "Shopping at Rive Gauche"]);
    await expect(
      client.query(
        `INSERT INTO outing (day_date, position, description) VALUES ('2026-11-06', 1, 'Bar')`,
      ),
    ).rejects.toThrow(/outing_day_date_position_key/);
  });
});
