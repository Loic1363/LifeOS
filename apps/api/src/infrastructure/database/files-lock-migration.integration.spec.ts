import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "files_lock_check";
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
];
const MIGRATION = "20261119200000_files_lock";
const EARLIER_ROWS = [
  "SELECT * FROM day_log ORDER BY date",
  "SELECT id, theme_id FROM app_settings",
  "SELECT id, display_name FROM profile",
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

describe("the Files lock migration", () => {
  it("applies after the earlier migrations and creates the three tables", async () => {
    await migrate();

    expect(
      await column(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name LIKE 'files_%' ORDER BY table_name`,
      ),
    ).toEqual(["files_lock", "files_lock_failure", "files_session"]);
  });

  it("writes the lock row without a password", async () => {
    await migrate();

    expect(await rows("SELECT id, password_hash FROM files_lock")).toEqual([
      { id: 1, password_hash: null },
    ]);
    expect(await column("SELECT count(*)::int FROM files_session")).toEqual([
      0,
    ]);
    expect(
      await column("SELECT count(*)::int FROM files_lock_failure"),
    ).toEqual([0]);
  });

  it("leaves every earlier row as it was", async () => {
    await client.query(
      "INSERT INTO day_log (date, weight_kg, updated_at) VALUES ('2026-11-18', 101.2, CURRENT_TIMESTAMP)",
    );
    const before = await earlierRows();

    await migrate();

    expect(await earlierRows()).toEqual(before);
    expect(before.map((table) => table.length)).toEqual([1, 1, 1]);
  });

  it("keeps a single lock row", async () => {
    await migrate();

    await expect(
      client.query(
        "INSERT INTO files_lock (id, updated_at) VALUES (2, CURRENT_TIMESTAMP)",
      ),
    ).rejects.toThrow(/files_lock_single_row/);
  });

  it("keeps one session per token digest", async () => {
    await migrate();
    const session =
      "INSERT INTO files_session (token_hash, created_at, expires_at) VALUES ('abc', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)";

    await client.query(session);

    await expect(client.query(session)).rejects.toThrow(
      /files_session_token_hash_key/,
    );
  });

  it("keeps one row of failures per device, with at least one failure", async () => {
    await migrate();
    const failure = (count: number): string =>
      `INSERT INTO files_lock_failure (client_address, failures, updated_at) VALUES ('10.8.0.2', ${String(count)}, CURRENT_TIMESTAMP)`;

    await expect(client.query(failure(0))).rejects.toThrow(
      /files_lock_failure_failures_positive/,
    );
    await client.query(failure(1));
    await expect(client.query(failure(2))).rejects.toThrow(
      /files_lock_failure_pkey/,
    );
  });
});
