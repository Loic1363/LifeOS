import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "plans_check";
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
];
const MIGRATION = "20261128190000_plans";
const EARLIER_ROWS = [
  "SELECT * FROM day_log ORDER BY date",
  "SELECT id, name, color, visible, includes_runs, includes_workouts, is_default FROM calendar ORDER BY id",
  "SELECT * FROM milestone_coin_entry ORDER BY id",
  "SELECT * FROM fresh_start ORDER BY id",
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

function plan(columns: string, values: string): string {
  return `INSERT INTO plan (category, name, rhythm_kind, active_from, ${columns}) VALUES ('home', 'Vacuum', ${values})`;
}

const EVERY_TEN_DAYS = plan(
  "interval_count, interval_unit, tolerance_days",
  "'interval', '2026-12-01', 10, 'days', 3",
);

function occurrence(state: string, doneOn: string | null): string {
  return `INSERT INTO plan_occurrence (plan_id, due_on, planned_on, window_start, window_end, state, done_on, resolved_by, title) VALUES (1, '2026-12-01', '2026-12-01', '2026-12-01', '2026-12-04', '${state}', ${doneOn === null ? "NULL" : `'${doneOn}'`}, 'manual', 'Vacuum')`;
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

describe("the plans migration", () => {
  it("applies after the earlier migrations and creates two empty tables", async () => {
    await migrate();

    expect(
      await column(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name LIKE 'plan%' ORDER BY table_name`,
      ),
    ).toEqual(["plan", "plan_occurrence"]);
    expect(await column("SELECT count(*)::int FROM plan")).toEqual([0]);
    expect(await column("SELECT count(*)::int FROM plan_occurrence")).toEqual([
      0,
    ]);
  });

  it("adds no instant column", async () => {
    await migrate();

    expect(
      await column(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name IN ('plan', 'plan_occurrence') AND data_type LIKE 'timestamp%'`,
      ),
    ).toEqual([]);
  });

  it("leaves every earlier row as it was and includes the plans in every calendar", async () => {
    await client.query(
      "INSERT INTO day_log (date, weight_kg, updated_at) VALUES ('2026-11-19', 101.2, CURRENT_TIMESTAMP)",
    );
    await client.query(
      "INSERT INTO calendar (name, color, visible, position, includes_runs, updated_at) VALUES ('Work', 'drinks', true, 1, false, CURRENT_TIMESTAMP)",
    );
    await client.query(
      "INSERT INTO milestone_coin_entry (earned_on, amount, source_kind, source_id, label) VALUES ('2026-11-19', 10, 'mission', 'day:2026-11-19:push-ups-30', '30 push-ups')",
    );
    await client.query(
      "INSERT INTO fresh_start (performed_at, start_date, categories, backup_name, backup_created_at, today_weight_kg, estimated_days) VALUES (CURRENT_TIMESTAMP, '2026-11-27', ARRAY['drinks', 'milestones'], 'lifeos-pre-reset', CURRENT_TIMESTAMP, 99.4, 0)",
    );
    const before = await earlierRows();

    await migrate();

    expect(await earlierRows()).toEqual(before);
    expect(before.map((table) => table.length)).toEqual([1, 2, 1, 1]);
    expect(
      await column("SELECT includes_plans FROM calendar ORDER BY id"),
    ).toEqual([true, true]);
  });

  it("lets a fresh start name the plans history, and still no unknown category", async () => {
    await migrate();
    const reset = (category: string) =>
      client.query(
        `INSERT INTO fresh_start (performed_at, start_date, categories, backup_name, backup_created_at, today_weight_kg, estimated_days) VALUES (CURRENT_TIMESTAMP, '2026-12-01', ARRAY['${category}'], 'lifeos-pre-reset', CURRENT_TIMESTAMP, 99.4, 0)`,
      );

    await reset("plans");
    await expect(reset("weight")).rejects.toThrow(
      /fresh_start_known_categories/,
    );
  });

  it("lets the ledger hold the coins of an occurrence and of a period goal", async () => {
    await migrate();
    await client.query(
      "INSERT INTO milestone_coin_entry (earned_on, amount, source_kind, source_id, label) VALUES ('2026-12-01', 5, 'plan_occurrence', '1:2026-12-01', 'Vacuum'), ('2026-12-06', 15, 'plan_period', '2:2026-12-06', 'Read')",
    );

    expect(
      await column(
        "SELECT source_kind::text FROM milestone_coin_entry ORDER BY id",
      ),
    ).toEqual(["plan_occurrence", "plan_period"]);
  });

  it("keeps each shape with its own fields", async () => {
    await migrate();

    await client.query(EVERY_TEN_DAYS);
    await client.query(
      plan(
        "weekdays, start_minute, end_minute",
        "'weekdays', '2026-12-01', ARRAY[2, 4], 1140, 1200",
      ),
    );
    await client.query(
      plan("day_of_month, tolerance_days", "'monthly', '2026-12-01', 1, 3"),
    );
    await client.query(
      plan(
        "goal_period, goal_unit, goal_amount",
        "'goal', '2026-12-01', 'week', 'pages', 100",
      ),
    );
    await expect(
      client.query(plan("tolerance_days", "'interval', '2026-12-01', 3")),
    ).rejects.toThrow(/plan_interval_with_its_kind/);
    await expect(
      client.query(
        plan("weekdays", "'weekdays', '2026-12-01', ARRAY[]::SMALLINT[]"),
      ),
    ).rejects.toThrow(/plan_weekdays_with_their_kind/);
    await expect(
      client.query(plan("weekdays", "'weekdays', '2026-12-01', ARRAY[8]")),
    ).rejects.toThrow(/plan_weekdays_range/);
    await expect(
      client.query(
        plan(
          "weekdays, start_minute, end_minute",
          "'weekdays', '2026-12-01', ARRAY[2], 1200, 1140",
        ),
      ),
    ).rejects.toThrow(/plan_end_after_start/);
    await expect(
      client.query(
        plan("day_of_month, tolerance_days", "'monthly', '2026-12-01', 32, 0"),
      ),
    ).rejects.toThrow(/plan_day_of_month_range/);
    await expect(
      client.query(
        plan(
          "goal_period, goal_unit, goal_amount",
          "'goal', '2026-12-01', 'week', 'pages', 0",
        ),
      ),
    ).rejects.toThrow(/plan_goal_amount_range/);
    await expect(
      client.query(
        plan(
          "interval_count, interval_unit, tolerance_days, routine_id, book_id",
          "'interval', '2026-12-01', 10, 'days', 3, 1, 1",
        ),
      ),
    ).rejects.toThrow(/plan_one_link_at_most/);
  });

  it("stores one occurrence per plan and due date, done only with its day", async () => {
    await migrate();
    await client.query(EVERY_TEN_DAYS);

    await client.query(occurrence("done", "2026-12-02"));
    await expect(client.query(occurrence("missed", null))).rejects.toThrow(
      /plan_occurrence_plan_id_due_on_key/,
    );
    await client.query("DELETE FROM plan_occurrence");
    await expect(client.query(occurrence("done", null))).rejects.toThrow(
      /plan_occurrence_done_has_its_day/,
    );
    await expect(
      client.query(occurrence("missed", "2026-12-02")),
    ).rejects.toThrow(/plan_occurrence_done_has_its_day/);
  });

  it("removes the occurrences with their plan and keeps a plan whose routine is removed", async () => {
    await migrate();
    await client.query(
      "INSERT INTO gym_routine (name, position, updated_at) VALUES ('Home routine', 0, CURRENT_TIMESTAMP)",
    );
    await client.query(
      "INSERT INTO plan (category, name, rhythm_kind, active_from, weekdays, routine_id) VALUES ('gym', 'Gym', 'weekdays', '2026-12-01', ARRAY[2], 1)",
    );
    await client.query(occurrence("declined", null));

    await client.query("DELETE FROM gym_routine");
    expect(await column("SELECT routine_id FROM plan")).toEqual([null]);

    await client.query("DELETE FROM plan");
    expect(await column("SELECT count(*)::int FROM plan_occurrence")).toEqual([
      0,
    ]);
  });
});
