import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "drinks_layout_removal_check";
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
  "20261201180000_interface_style",
  "20261205120000_learning_videos",
  "20261211120000_routines",
  "20261213120000_atlas_default_style",
  "20261216180000_statistics_start",
  "20261216210000_statistics_chart",
  "20261219120000_interface_language",
  "20261221180000_drinks_layout",
  "20261223180000_sleep_goals",
  "20261224120000_event_day_off",
];
const MIGRATION = "20261227120000_drop_drinks_layout";
const SETTINGS_ROW =
  "SELECT id, theme_id, style_id, language, statistics_from, created_at, updated_at FROM app_settings";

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

async function settingsColumns(): Promise<readonly string[]> {
  return (
    await rows(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name = 'app_settings' ORDER BY column_name`,
    )
  ).map((row) => String(row["column_name"]));
}

describe("the migration that removes the layout of Drinks", () => {
  it("keeps the settings row as it is, whatever layout it held, and drops the column", async () => {
    await client.query(
      "UPDATE app_settings SET theme_id = 'default-dark', style_id = 'studio', language = 'fr', drinks_layout = 'sidebar' WHERE id = 1",
    );
    const before = await rows(SETTINGS_ROW);

    await migrate();

    expect(await rows(SETTINGS_ROW)).toEqual(before);
    expect(await settingsColumns()).toEqual([
      "created_at",
      "id",
      "language",
      "statistics_from",
      "style_id",
      "theme_id",
      "updated_at",
    ]);
  });
});
