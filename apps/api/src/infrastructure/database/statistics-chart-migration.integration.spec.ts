import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "statistics_chart_check";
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
];
const MIGRATION = "20261216210000_statistics_chart";
const TABLES =
  "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() ORDER BY table_name";
const NIGHT =
  "SELECT date::text, deep_seconds, light_seconds, rem_seconds, awake_seconds FROM garmin_sleep";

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

describe("the migration of the charts", () => {
  it("adds one empty table and nothing else", async () => {
    const before = await rows(TABLES);

    await migrate();

    const added = (await rows(TABLES)).filter(
      ({ table_name }) =>
        !before.some((table) => table["table_name"] === table_name),
    );
    expect(added).toEqual([{ table_name: "statistics_chart" }]);
    expect(await rows("SELECT * FROM statistics_chart")).toEqual([]);
  });

  it("finds the four sleep phases already stored and leaves them as they are", async () => {
    await client.query(
      "INSERT INTO garmin_sleep (date, deep_seconds, light_seconds, rem_seconds, awake_seconds, raw_payload, fetched_at, updated_at) VALUES ('2026-11-10', 5400, 14400, 6120, 600, '{}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
    );
    const before = await rows(NIGHT);

    await migrate();

    expect(before).toHaveLength(1);
    expect(await rows(NIGHT)).toEqual(before);
  });
});
