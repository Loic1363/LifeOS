import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "calendars_as_views_check";
const EARLIER_MIGRATIONS = [
  "20261111200122_daily_log",
  "20261112145248_weight_plan_and_running_goal",
  "20261113150000_garmin_sync",
  "20261113210000_alcohol_goals",
  "20261114120000_calendar",
  "20261114140000_drink_time",
];
const MIGRATION = "20261114180000_calendars_as_views";
const EVENT_FACTS =
  "id, title, notes, all_day, start_date::text, start_minute, end_date::text, end_minute, recurrence_frequency, recurrence_interval, recurrence_until::text, created_at, updated_at";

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

function calendars(): Promise<readonly Record<string, unknown>[]> {
  return rows(
    "SELECT id, name, color, visible, position, is_default, includes_belgian_holidays, includes_runs, includes_evenings_out FROM calendar ORDER BY id",
  );
}

function eventFacts(): Promise<readonly Record<string, unknown>[]> {
  return rows(`SELECT ${EVENT_FACTS} FROM calendar_event ORDER BY id`);
}

const MERGED_DEFAULT = {
  name: "My calendar",
  visible: true,
  position: 0,
  is_default: true,
  includes_belgian_holidays: true,
  includes_runs: true,
  includes_evenings_out: true,
};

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

describe("the migration to calendars as views", () => {
  it("starts from the two calendars of the earlier model", async () => {
    expect(
      (await rows("SELECT name FROM calendar ORDER BY id")).map(
        (row) => row["name"],
      ),
    ).toEqual(["My calendar", "Professional"]);
  });

  it("merges every calendar into the oldest one, with identical events", async () => {
    await client.query(
      `UPDATE calendar SET name = 'Home', visible = false WHERE id = 1`,
    );
    await client.query(
      `INSERT INTO calendar (name, color, visible, position, updated_at) VALUES ('Family', 'heart', false, 2, CURRENT_TIMESTAMP)`,
    );
    await client.query(`
      INSERT INTO calendar_event (calendar_id, title, notes, all_day, start_date, start_minute, end_date, end_minute, recurrence_frequency, recurrence_interval, recurrence_until, updated_at) VALUES
        (1, 'Dentist', NULL, false, '2026-11-10', 510, '2026-11-10', 555, NULL, NULL, NULL, '2026-11-01T08:00:00Z'),
        (2, 'Team meeting', 'Room 2', false, '2026-09-14', 600, '2026-09-14', 660, 'weekly', 1, NULL, '2026-11-02T08:00:00Z'),
        (2, 'Monthly report', NULL, false, '2025-01-31', 540, '2025-01-31', 600, 'monthly', 1, '2027-01-31', '2026-11-03T08:00:00Z'),
        (3, 'Weekend in the Ardennes', NULL, true, '2026-11-13', NULL, '2026-11-15', NULL, NULL, NULL, NULL, '2026-11-04T08:00:00Z'),
        (3, 'Anne''s birthday', NULL, true, '1988-02-29', NULL, '1988-02-29', NULL, 'yearly', 1, NULL, '2026-11-05T08:00:00Z')
    `);
    const before = await eventFacts();

    await migrate();

    expect(await calendars()).toEqual([
      { ...MERGED_DEFAULT, id: 1, color: "sleep" },
    ]);
    expect(await eventFacts()).toEqual(before);
    expect(before).toHaveLength(5);
    expect(
      await rows("SELECT DISTINCT calendar_id FROM calendar_event"),
    ).toEqual([{ calendar_id: 1 }]);
  });

  it("keeps the oldest calendar by creation time, whatever its identifier, and its colour", async () => {
    await client.query(
      `UPDATE calendar SET created_at = '2026-11-14T12:00:00Z' WHERE id = 1`,
    );
    await client.query(
      `UPDATE calendar SET created_at = '2026-11-01T12:00:00Z' WHERE id = 2`,
    );
    await client.query(
      `INSERT INTO calendar_event (calendar_id, title, all_day, start_date, end_date, updated_at) VALUES (1, 'Trip', true, '2026-11-20', '2026-11-22', CURRENT_TIMESTAMP)`,
    );

    await migrate();

    expect(await calendars()).toEqual([
      { ...MERGED_DEFAULT, id: 2, color: "drinks" },
    ]);
    expect(await rows("SELECT title, calendar_id FROM calendar_event")).toEqual(
      [{ title: "Trip", calendar_id: 2 }],
    );
  });

  it("makes a single existing calendar the default one and keeps its events", async () => {
    await client.query(`DELETE FROM calendar WHERE id = 1`);
    await client.query(
      `INSERT INTO calendar_event (calendar_id, title, all_day, start_date, end_date, updated_at) VALUES (2, 'Trip', true, '2026-11-20', '2026-11-22', CURRENT_TIMESTAMP)`,
    );
    const before = await eventFacts();

    await migrate();

    expect(await calendars()).toEqual([
      { ...MERGED_DEFAULT, id: 2, color: "drinks" },
    ]);
    expect(await eventFacts()).toEqual(before);
  });

  it('creates "My calendar" in a database without any calendar', async () => {
    await client.query(`DELETE FROM calendar`);

    await migrate();

    const created = await calendars();
    expect(created).toEqual([
      { ...MERGED_DEFAULT, id: created[0]?.["id"], color: "sleep" },
    ]);
    expect(await eventFacts()).toEqual([]);
  });

  it("drops the settings of the built-in calendars and their type", async () => {
    await client.query(
      `INSERT INTO built_in_calendar_setting (key, visible, updated_at) VALUES ('runs', false, CURRENT_TIMESTAMP)`,
    );

    await migrate();

    expect(
      await rows(
        `SELECT to_regclass('${SCRATCH_SCHEMA}.built_in_calendar_setting') AS setting_table, (SELECT count(*)::int FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = '${SCRATCH_SCHEMA}' AND t.typname = 'built_in_calendar_key') AS key_types`,
      ),
    ).toEqual([{ setting_table: null, key_types: 0 }]);
    expect(await calendars()).toEqual([
      { ...MERGED_DEFAULT, id: 1, color: "sleep" },
    ]);
  });

  it("leaves a database that accepts one default calendar only", async () => {
    await migrate();
    await client.query(
      `INSERT INTO calendar (name, color, position, updated_at) VALUES ('Work', 'drinks', 1, CURRENT_TIMESTAMP)`,
    );

    await expect(
      client.query(`UPDATE calendar SET is_default = true WHERE name = 'Work'`),
    ).rejects.toThrow();
    await expect(
      client.query(
        `UPDATE calendar SET is_default = false WHERE name = 'Work'`,
      ),
    ).rejects.toThrow();
    expect(
      await rows(
        "SELECT includes_belgian_holidays, includes_runs, includes_evenings_out, is_default FROM calendar WHERE name = 'Work'",
      ),
    ).toEqual([
      {
        includes_belgian_holidays: true,
        includes_runs: true,
        includes_evenings_out: true,
        is_default: null,
      },
    ]);
  });
});
