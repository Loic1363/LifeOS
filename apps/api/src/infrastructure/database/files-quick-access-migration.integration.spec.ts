import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "files_quick_access_check";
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
  "20261115150000_outings_and_weekly_targets",
  "20261115190000_gym",
  "20261116210000_milestones",
  "20261117183000_coins_and_missions",
  "20261118210000_settings_and_profile",
  "20261119200000_files_lock",
];
const MIGRATION = "20261120190000_files_quick_access";
const EARLIER_ROWS = [
  "SELECT * FROM day_log ORDER BY date",
  "SELECT id, theme_id FROM app_settings",
  "SELECT id, password_hash FROM files_lock",
];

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

async function earlierRows(): Promise<
  readonly (readonly Record<string, unknown>[])[]
> {
  const tables: (readonly Record<string, unknown>[])[] = [];
  for (const sql of EARLIER_ROWS) {
    tables.push(await rows(sql));
  }
  return tables;
}

async function migrate(): Promise<void> {
  await client.query(await migrationSql(MIGRATION));
}

function pin(path: string, position: number): string {
  return `INSERT INTO files_quick_access (path, position) VALUES ('${path}', ${String(position)})`;
}

beforeAll(async () => {
  await client.connect();
});

beforeEach(async () => {
  await client.query(`DROP SCHEMA IF EXISTS "${SCRATCH_SCHEMA}" CASCADE`);
  await client.query(`CREATE SCHEMA "${SCRATCH_SCHEMA}"`);
  await client.query(`SET search_path TO "${SCRATCH_SCHEMA}"`);
  for (const name of EARLIER_MIGRATIONS) {
    await client.query(await migrationSql(name));
  }
});

afterAll(async () => {
  await client.query(`DROP SCHEMA IF EXISTS "${SCRATCH_SCHEMA}" CASCADE`);
  await client.end();
});

describe("the Quick access migration", () => {
  it("applies after the earlier migrations and creates one empty table", async () => {
    await migrate();

    expect(
      await column(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name LIKE 'files_%' ORDER BY table_name`,
      ),
    ).toEqual([
      "files_lock",
      "files_lock_failure",
      "files_quick_access",
      "files_session",
    ]);
    expect(
      await column("SELECT count(*)::int FROM files_quick_access"),
    ).toEqual([0]);
  });

  it("leaves every earlier row as it was", async () => {
    await client.query(
      "INSERT INTO day_log (date, weight_kg, updated_at) VALUES ('2026-11-19', 101.2, CURRENT_TIMESTAMP)",
    );
    const before = await earlierRows();

    await migrate();

    expect(await earlierRows()).toEqual(before);
    expect(before.map((table) => table.length)).toEqual([1, 1, 1]);
  });

  it("keeps one pin per folder, whatever the case", async () => {
    await migrate();
    await client.query(pin("Photos/2026", 0));

    await expect(client.query(pin("photos/2026", 1))).rejects.toThrow(
      /files_quick_access_path_key/,
    );
    await client.query(pin("Photos/2027", 1));
  });

  it("refuses an empty path and a negative position", async () => {
    await migrate();

    await expect(client.query(pin("", 0))).rejects.toThrow(
      /files_quick_access_path_not_empty/,
    );
    await expect(client.query(pin("Photos", -1))).rejects.toThrow(
      /files_quick_access_position_not_negative/,
    );
  });

  it("numbers the pins by itself and dates them", async () => {
    await migrate();
    await client.query(pin("Photos", 0));
    await client.query(pin("Documents", 1));

    expect(
      await rows(
        "SELECT id, path, position, created_at IS NOT NULL AS dated FROM files_quick_access ORDER BY id",
      ),
    ).toEqual([
      { id: 1, path: "Photos", position: 0, dated: true },
      { id: 2, path: "Documents", position: 1, dated: true },
    ]);
  });
});
