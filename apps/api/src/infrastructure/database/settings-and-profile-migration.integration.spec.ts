import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";
import {
  HEIGHT_CM_MAX,
  HEIGHT_CM_MIN,
  INITIAL_DISPLAY_NAME,
} from "../../domain/profile/profile.js";
import { DEFAULT_THEME_ID } from "../../domain/settings/settings.js";

const SCRATCH_SCHEMA = "settings_and_profile_check";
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
];
const MIGRATION = "20261118210000_settings_and_profile";
const EARLIER_ROWS = [
  "SELECT * FROM day_log ORDER BY date",
  "SELECT id, weekly_drink_limit, target_weight_kg FROM goals",
  "SELECT id, missions_start FROM milestone_reward_state",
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

async function earlierRows(): Promise<
  readonly (readonly Record<string, unknown>[])[]
> {
  const tables: (readonly Record<string, unknown>[])[] = [];
  for (const sql of EARLIER_ROWS) {
    tables.push(await rows(sql));
  }
  return tables;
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

async function logEarlierData(): Promise<void> {
  await client.query(`
    INSERT INTO day_log (date, weight_kg, mood, memo, updated_at) VALUES
      ('2026-11-17', 101.2, 4, 'Quiet day', CURRENT_TIMESTAMP)
  `);
  await client.query(`
    INSERT INTO goals (id, weekly_drink_limit, target_weight_kg, updated_at) VALUES
      (1, 7, 80, CURRENT_TIMESTAMP)
  `);
}

async function addPhoto(): Promise<void> {
  await client.query(
    "INSERT INTO profile_photo (media_type, content) VALUES ('image/png', '\\x89504e47')",
  );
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

describe("the settings and profile migration", () => {
  it("applies after the earlier migrations and creates the three tables", async () => {
    await migrate();

    expect(
      await column(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name IN ('app_settings', 'profile', 'profile_photo') ORDER BY table_name`,
      ),
    ).toEqual(["app_settings", "profile", "profile_photo"]);
  });

  it("writes the settings row on the default theme", async () => {
    await migrate();

    expect(await rows("SELECT id, theme_id FROM app_settings")).toEqual([
      { id: 1, theme_id: DEFAULT_THEME_ID },
    ]);
  });

  it("writes the profile row with the name and nothing else", async () => {
    await migrate();

    expect(
      await rows(
        "SELECT id, display_name, birth_date, height_cm, photo_id FROM profile",
      ),
    ).toEqual([
      {
        id: 1,
        display_name: INITIAL_DISPLAY_NAME,
        birth_date: null,
        height_cm: null,
        photo_id: null,
      },
    ]);
    expect(await column("SELECT count(*)::int FROM profile_photo")).toEqual([
      0,
    ]);
  });

  it("leaves every earlier row as it was", async () => {
    await logEarlierData();
    const before = await earlierRows();

    await migrate();

    expect(await earlierRows()).toEqual(before);
    expect(before.map((table) => table.length)).toEqual([1, 1, 1]);
  });

  it("keeps a single row of settings and a single profile", async () => {
    await migrate();

    await expect(
      client.query(
        "INSERT INTO app_settings (id, updated_at) VALUES (2, CURRENT_TIMESTAMP)",
      ),
    ).rejects.toThrow(/app_settings_single_row/);
    await expect(
      client.query(
        "INSERT INTO profile (id, display_name, updated_at) VALUES (2, 'Somebody', CURRENT_TIMESTAMP)",
      ),
    ).rejects.toThrow(/profile_single_row/);
  });

  it("gives a settings row the default theme when none is named", async () => {
    await migrate();
    await client.query("DELETE FROM app_settings");

    await client.query(
      "INSERT INTO app_settings (id, updated_at) VALUES (1, CURRENT_TIMESTAMP)",
    );

    expect(await column("SELECT theme_id FROM app_settings")).toEqual([
      DEFAULT_THEME_ID,
    ]);
  });

  it("keeps the height between 50 and 260 cm, or empty", async () => {
    await migrate();

    await client.query(
      `UPDATE profile SET height_cm = ${String(HEIGHT_CM_MIN)}`,
    );
    await client.query(
      `UPDATE profile SET height_cm = ${String(HEIGHT_CM_MAX)}`,
    );
    await client.query("UPDATE profile SET height_cm = NULL");
    await expect(
      client.query(
        `UPDATE profile SET height_cm = ${String(HEIGHT_CM_MIN - 1)}`,
      ),
    ).rejects.toThrow(/profile_height_cm_range/);
    await expect(
      client.query(
        `UPDATE profile SET height_cm = ${String(HEIGHT_CM_MAX + 1)}`,
      ),
    ).rejects.toThrow(/profile_height_cm_range/);
  });

  it("empties the photo of the profile when the photo row is deleted", async () => {
    await migrate();
    await addPhoto();
    await client.query("UPDATE profile SET photo_id = 1");

    await client.query("DELETE FROM profile_photo");

    expect(await column("SELECT photo_id FROM profile")).toEqual([null]);
  });

  it("refuses a photo that does not exist", async () => {
    await migrate();

    await expect(
      client.query("UPDATE profile SET photo_id = 99"),
    ).rejects.toThrow(/profile_photo_id_fkey/);
  });
});
