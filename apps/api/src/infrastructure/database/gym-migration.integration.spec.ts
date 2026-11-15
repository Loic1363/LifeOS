import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";
import {
  BUILT_IN_EXERCISES,
  normalizeExerciseName,
} from "../../domain/gym/exercise.js";

const SCRATCH_SCHEMA = "gym_check";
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
];
const MIGRATION = "20261115190000_gym";
const GYM_TABLES = [
  "gym_exercise",
  "gym_routine",
  "gym_routine_exercise",
  "gym_set",
  "gym_workout",
];
const EARLIER_ROWS = [
  "SELECT * FROM day_log ORDER BY date",
  "SELECT * FROM outing ORDER BY id",
  "SELECT * FROM drink_serving ORDER BY day_date, position",
  "SELECT id, weekly_drink_limit, weekly_alcohol_free_days, weekly_running_km, weekly_english_episodes, weekly_pages_read, weekly_new_senses, weekly_outings, target_weight_kg FROM goals",
  "SELECT id, name, color, visible, position, is_default, includes_belgian_holidays, includes_runs, includes_outings FROM calendar ORDER BY id",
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
      ('2026-11-13', 101.2, 4, 'Quiet day', CURRENT_TIMESTAMP),
      ('2026-11-14', NULL, NULL, NULL, CURRENT_TIMESTAMP)
  `);
  await client.query(`
    INSERT INTO outing (day_date, position, description, start_minute, end_minute) VALUES
      ('2026-11-14', 0, 'Dinner at Chez Marcel', 1170, 1380)
  `);
  await client.query(`
    INSERT INTO drink_serving (day_date, position, type, size_ml, quantity, abv_percent) VALUES
      ('2026-11-13', 0, 'coffee', NULL, 2, NULL)
  `);
  await client.query(`
    INSERT INTO goals (id, weekly_drink_limit, weekly_alcohol_free_days, weekly_running_km, weekly_outings, target_weight_kg, updated_at) VALUES
      (1, 7, 5, 20, 2, 80, CURRENT_TIMESTAMP)
  `);
  await client.query(`
    INSERT INTO calendar (name, color, visible, position, is_default, includes_belgian_holidays, includes_runs, includes_outings, updated_at) VALUES
      ('Work', 'drinks', true, 1, NULL, true, false, false, CURRENT_TIMESTAMP)
  `);
}

async function addExercise(values: string): Promise<void> {
  await client.query(
    `INSERT INTO gym_exercise (name, normalized_name, measure, load, built_in_key, figure, updated_at) VALUES (${values}, CURRENT_TIMESTAMP)`,
  );
}

async function addWorkoutWithSet(amounts: string): Promise<void> {
  await client.query(
    "INSERT INTO gym_workout (id, log_day, updated_at) VALUES (1, '2026-11-15', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING",
  );
  await client.query(
    `INSERT INTO gym_set (workout_id, position, exercise_id, reps, seconds, weight_kg) VALUES (1, 0, 1, ${amounts})`,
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

describe("the gym migration", () => {
  it("applies to an empty database and creates the five gym tables", async () => {
    await migrate();

    expect(
      await column(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name LIKE 'gym_%' ORDER BY table_name`,
      ),
    ).toEqual(GYM_TABLES);
  });

  it("inserts the six built-in exercises of the domain, each with its figure", async () => {
    await migrate();

    expect(
      await rows(
        "SELECT built_in_key AS key, name, normalized_name, measure::text, load::text, figure FROM gym_exercise ORDER BY id",
      ),
    ).toEqual(
      BUILT_IN_EXERCISES.map(({ key, name, measure, load, figure }) => ({
        key,
        name,
        normalized_name: normalizeExerciseName(name),
        measure,
        load,
        figure,
      })),
    );
  });

  it("leaves every earlier row as it was", async () => {
    await logEarlierData();
    const before = await Promise.all(EARLIER_ROWS.map(rows));

    await migrate();

    expect(await Promise.all(EARLIER_ROWS.map(rows))).toEqual(before);
    expect(before.map((table) => table.length)).toEqual([2, 1, 1, 1, 2]);
  });

  it("gives the goals an empty gym target and every calendar the workouts source", async () => {
    await logEarlierData();

    await migrate();

    expect(await column("SELECT weekly_gym_sessions FROM goals")).toEqual([
      null,
    ]);
    expect(
      await column("SELECT includes_workouts FROM calendar ORDER BY id"),
    ).toEqual([true, true]);
  });

  it("keeps the gym target between 1 and 7 sessions", async () => {
    await logEarlierData();
    await migrate();

    await client.query("UPDATE goals SET weekly_gym_sessions = 7");
    await expect(
      client.query("UPDATE goals SET weekly_gym_sessions = 0"),
    ).rejects.toThrow(/goals_weekly_gym_sessions_range/);
    await expect(
      client.query("UPDATE goals SET weekly_gym_sessions = 8"),
    ).rejects.toThrow(/goals_weekly_gym_sessions_range/);
  });

  it("accepts a machine and a barbell as new exercise rows, without touching the others", async () => {
    await migrate();
    const before = await rows("SELECT * FROM gym_exercise ORDER BY id");

    await addExercise(
      "'Leg press machine', 'leg press machine', 'reps', 'weighted', NULL, NULL",
    );
    await addExercise(
      "'Barbell squat', 'barbell squat', 'reps', 'weighted', NULL, NULL",
    );

    expect(
      (await rows("SELECT * FROM gym_exercise ORDER BY id")).slice(0, 6),
    ).toEqual(before);
    expect(await column("SELECT count(*)::int FROM gym_exercise")).toEqual([8]);
  });

  it("refuses a built-in exercise without a figure, a figure without a key and a name used twice", async () => {
    await migrate();

    await expect(
      addExercise("'Lunge', 'lunge', 'reps', 'bodyweight', 'lunge', NULL"),
    ).rejects.toThrow(/gym_exercise_built_in_has_figure/);
    await expect(
      addExercise("'Lunge', 'lunge', 'reps', 'bodyweight', NULL, 'lunge'"),
    ).rejects.toThrow(/gym_exercise_built_in_has_figure/);
    await expect(
      addExercise("'PLANK', 'plank', 'seconds', 'bodyweight', NULL, NULL"),
    ).rejects.toThrow(/gym_exercise_normalized_name_key/);
  });

  it("stores a set with repetitions or with seconds, never both and never neither", async () => {
    await migrate();

    await addWorkoutWithSet("8, NULL, NULL");
    await expect(addWorkoutWithSet("8, 30, NULL")).rejects.toThrow(
      /gym_set_one_measure/,
    );
    await expect(addWorkoutWithSet("NULL, NULL, NULL")).rejects.toThrow(
      /gym_set_one_measure/,
    );
    await expect(addWorkoutWithSet("0, NULL, NULL")).rejects.toThrow(
      /gym_set_reps_range/,
    );
    await expect(addWorkoutWithSet("8, NULL, 0.1")).rejects.toThrow(
      /gym_set_weight_range/,
    );
  });

  it("removes the sets with their workout and keeps an exercise that has sets", async () => {
    await migrate();
    await addWorkoutWithSet("8, NULL, NULL");

    await expect(
      client.query("DELETE FROM gym_exercise WHERE id = 1"),
    ).rejects.toThrow(/gym_set_exercise_id_fkey/);
    await client.query("DELETE FROM gym_workout WHERE id = 1");

    expect(await column("SELECT count(*)::int FROM gym_set")).toEqual([0]);
  });

  it("keeps a workout and forgets its routine when the routine is deleted", async () => {
    await migrate();
    await client.query(
      "INSERT INTO gym_routine (id, name, position, updated_at) VALUES (1, 'Home routine', 0, CURRENT_TIMESTAMP)",
    );
    await client.query(
      "INSERT INTO gym_routine_exercise (routine_id, position, exercise_id, sets, reps) VALUES (1, 0, 1, 3, 8)",
    );
    await client.query(
      "INSERT INTO gym_workout (id, log_day, routine_id, updated_at) VALUES (1, '2026-11-15', 1, CURRENT_TIMESTAMP)",
    );

    await client.query("DELETE FROM gym_routine WHERE id = 1");

    expect(await column("SELECT routine_id FROM gym_workout")).toEqual([null]);
    expect(
      await column("SELECT count(*)::int FROM gym_routine_exercise"),
    ).toEqual([0]);
  });

  it("keeps the rest of a routine between 5 seconds and 10 minutes, one minute by default", async () => {
    await migrate();
    await client.query(
      "INSERT INTO gym_routine (id, name, position, updated_at) VALUES (1, 'Home routine', 0, CURRENT_TIMESTAMP)",
    );

    expect(await column("SELECT rest_seconds FROM gym_routine")).toEqual([60]);
    await expect(
      client.query("UPDATE gym_routine SET rest_seconds = 4"),
    ).rejects.toThrow(/gym_routine_rest_range/);
    await expect(
      client.query("UPDATE gym_routine SET rest_seconds = 601"),
    ).rejects.toThrow(/gym_routine_rest_range/);
  });
});
