import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";
import { DEFAULT_STYLE_ID } from "../../domain/settings/settings.js";

const SCRATCH_SCHEMA = "interface_style_check";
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
  "20261120190000_files_quick_access",
  "20261123230000_files_quick_access_exact_path",
  "20261127230000_fresh_start",
  "20261128140000_instant_correction",
  "20261128190000_plans",
  "20261129130000_plan_declined_on",
];
const MIGRATION = "20261201180000_interface_style";
const SETTINGS_ROW =
  "SELECT id, theme_id, created_at, updated_at FROM app_settings";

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

describe("the migration of the interface style", () => {
  it("puts an existing installation on Classic and keeps its theme", async () => {
    await client.query(
      "UPDATE app_settings SET theme_id = 'default-dark' WHERE id = 1",
    );
    const before = await rows(SETTINGS_ROW);

    await migrate();

    expect(await rows(SETTINGS_ROW)).toEqual(before);
    expect(await rows("SELECT theme_id, style_id FROM app_settings")).toEqual([
      { theme_id: "default-dark", style_id: DEFAULT_STYLE_ID },
    ]);
  });

  it("gives Classic to a settings row written later without a style", async () => {
    await migrate();
    await client.query("DELETE FROM app_settings");
    await client.query(
      "INSERT INTO app_settings (id, theme_id, updated_at) VALUES (1, 'default', CURRENT_TIMESTAMP)",
    );

    expect(await rows("SELECT style_id FROM app_settings")).toEqual([
      { style_id: "classic" },
    ]);
  });

  it("refuses a style identifier longer than 40 characters or missing", async () => {
    await migrate();

    await expect(
      client.query(
        `UPDATE app_settings SET style_id = '${"a".repeat(41)}' WHERE id = 1`,
      ),
    ).rejects.toThrow();
    await expect(
      client.query("UPDATE app_settings SET style_id = NULL WHERE id = 1"),
    ).rejects.toThrow();
  });
});
