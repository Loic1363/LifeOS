import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { testDatabaseUrl } from "../../../test/integration/test-database.js";

const SCRATCH_SCHEMA = "routines_check";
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
];
const MIGRATION = "20261211120000_routines";
const LOG_DAY =
  "((CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Brussels') - INTERVAL '5 hours')::date";
const LONG_AGO = "2026-09-01";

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

async function single(sql: string): Promise<unknown> {
  const [row] = await rows(sql);
  if (row === undefined) {
    throw new Error(`No row for: ${sql}`);
  }
  return Object.values(row)[0];
}

async function migrate(): Promise<void> {
  await client.query(await migrationSql(MIGRATION));
}

async function refused(sql: string): Promise<boolean> {
  try {
    await client.query(sql);
    return false;
  } catch {
    return true;
  }
}

function everyDays(id: number, days: number): string {
  return `INSERT INTO plan (id, category, name, rhythm_kind, weekdays, interval_count, interval_unit, tolerance_days, active_from) VALUES (${String(id)}, 'home', 'Every ${String(days)} days', 'interval', '{}', ${String(days)}, 'days', 0, '${LONG_AGO}')`;
}

function everyWeeks(id: number, weeks: number): string {
  return `INSERT INTO plan (id, category, name, rhythm_kind, weekdays, interval_count, interval_unit, tolerance_days, active_from) VALUES (${String(id)}, 'home', 'Every ${String(weeks)} weeks', 'interval', '{}', ${String(weeks)}, 'weeks', 3, '${LONG_AGO}')`;
}

function goal(
  id: number,
  category: string,
  period: string,
  unit: string,
  amount: number,
): string {
  return `INSERT INTO plan (id, category, name, rhythm_kind, weekdays, goal_period, goal_unit, goal_amount, active_from) VALUES (${String(id)}, '${category}', 'Goal ${String(id)}', 'goal', '{}', '${period}', '${unit}', ${String(amount)}, '${LONG_AGO}')`;
}

const TUESDAY_EVENING =
  "INSERT INTO plan (id, category, name, rhythm_kind, weekdays, start_minute, end_minute, active_from) VALUES (1, 'gym', 'Tuesday gym', 'weekdays', '{2}', 1140, 1200, '2026-09-01')";
const FIRST_OF_THE_MONTH = `INSERT INTO plan (id, category, name, rhythm_kind, weekdays, day_of_month, tolerance_days, active_from) VALUES (2, 'home', 'Sheets', 'monthly', '{}', 1, 3, '${LONG_AGO}')`;

function occurrence(
  planId: number,
  dueOn: string,
  state: string,
  changes: {
    readonly plannedOn?: string;
    readonly doneOn?: string;
    readonly windowEnd?: string;
    readonly goal?: string;
  } = {},
): string {
  const plannedOn = changes.plannedOn ?? dueOn;
  const doneOn = changes.doneOn === undefined ? "NULL" : `'${changes.doneOn}'`;
  const goalColumns = changes.goal ?? "NULL, NULL, NULL";
  return `INSERT INTO plan_occurrence (plan_id, due_on, planned_on, window_start, window_end, state, done_on, resolved_by, title, goal_period, goal_unit, goal_amount) VALUES (${String(planId)}, '${dueOn}', '${plannedOn}', '${dueOn}', '${changes.windowEnd ?? plannedOn}', '${state}', ${doneOn}, 'manual', 'Occurrence', ${goalColumns})`;
}

async function rhythmOf(id: number): Promise<Record<string, unknown>> {
  const [row] = await rows(
    `SELECT rhythm_kind, goal_period, every_weeks, goal_unit, goal_amount::float AS amount, active_from = ${LOG_DAY} AS counts_from_the_log_day FROM plan WHERE id = ${String(id)}`,
  );
  if (row === undefined) {
    throw new Error(`No plan ${String(id)}`);
  }
  return row;
}

function timesEvery(
  amount: number,
  period: "week" | "month",
  everyWeeksOfPeriod: number,
): Record<string, unknown> {
  return {
    rhythm_kind: "frequency",
    goal_period: period,
    every_weeks: everyWeeksOfPeriod,
    goal_unit: "times",
    amount,
    counts_from_the_log_day: true,
  };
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

describe("the routines migration", () => {
  it("applies on a database without any plan and drops what calendars said about plans", async () => {
    await migrate();

    expect(
      await rows(
        `SELECT column_name FROM information_schema.columns WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name = 'calendar' AND column_name = 'includes_plans'`,
      ),
    ).toEqual([]);
    expect(
      (
        await rows(
          `SELECT column_name FROM information_schema.columns WHERE table_schema = '${SCRATCH_SCHEMA}' AND table_name = 'plan' ORDER BY column_name`,
        )
      ).map((row) => row["column_name"]),
    ).toEqual([
      "active_from",
      "archived_on",
      "book_id",
      "category",
      "end_minute",
      "ends_on",
      "every_weeks",
      "goal_amount",
      "goal_period",
      "goal_unit",
      "id",
      "name",
      "paused_on",
      "rhythm_kind",
      "routine_id",
      "series_id",
      "start_minute",
      "target_km",
      "weekdays",
    ]);
  });

  it("keeps a plan on weekdays as it is, every week and without a last day", async () => {
    await client.query(TUESDAY_EVENING);
    await migrate();

    expect(
      await rows(
        "SELECT rhythm_kind, weekdays, every_weeks, start_minute, end_minute, ends_on, active_from::text FROM plan",
      ),
    ).toEqual([
      {
        rhythm_kind: "weekdays",
        weekdays: [2],
        every_weeks: 1,
        start_minute: 1140,
        end_minute: 1200,
        ends_on: null,
        active_from: "2026-09-01",
      },
    ]);
  });

  it("turns a plan every few days into a number of times a week", async () => {
    await client.query(everyDays(1, 2));
    await client.query(everyDays(2, 3));
    await client.query(everyDays(3, 4));
    await migrate();

    expect(await rhythmOf(1)).toEqual(timesEvery(4, "week", 1));
    expect(await rhythmOf(2)).toEqual(timesEvery(2, "week", 1));
    expect(await rhythmOf(3)).toEqual(timesEvery(2, "week", 1));
  });

  it("turns a plan every 5 to 27 days into one time every 1 to 4 weeks", async () => {
    const days = [5, 10, 11, 17, 18, 25, 27];
    for (const [index, count] of days.entries()) {
      await client.query(everyDays(index + 1, count));
    }
    await client.query(everyWeeks(20, 2));
    await client.query(everyWeeks(21, 3));
    await migrate();

    const everyWeeksOf = async (id: number): Promise<unknown> =>
      (await rhythmOf(id))["every_weeks"];
    expect(await rhythmOf(1)).toEqual(timesEvery(1, "week", 1));
    expect(await everyWeeksOf(2)).toBe(1);
    expect(await everyWeeksOf(3)).toBe(2);
    expect(await everyWeeksOf(4)).toBe(2);
    expect(await everyWeeksOf(5)).toBe(3);
    expect(await everyWeeksOf(6)).toBe(4);
    expect(await rhythmOf(7)).toEqual(timesEvery(1, "week", 4));
    expect(await rhythmOf(20)).toEqual(timesEvery(1, "week", 2));
    expect(await rhythmOf(21)).toEqual(timesEvery(1, "week", 3));
  });

  it("turns a plan every 28 days or more, and a monthly plan, into one time a month", async () => {
    await client.query(everyDays(1, 28));
    await client.query(FIRST_OF_THE_MONTH);
    await client.query(everyWeeks(3, 5));
    await migrate();

    expect(await rhythmOf(1)).toEqual(timesEvery(1, "month", 1));
    expect(await rhythmOf(2)).toEqual(timesEvery(1, "month", 1));
    expect(await rhythmOf(3)).toEqual(timesEvery(1, "month", 1));
  });

  it("counts a goal of runs in times from the day after its last stored result, and leaves the other goals alone", async () => {
    await client.query(goal(1, "running", "week", "runs", 3));
    await client.query(goal(2, "reading", "week", "pages", 100));
    await client.query(goal(3, "running", "month", "kilometres", 40.5));
    await client.query(
      occurrence(1, "2099-01-04", "done", {
        doneOn: "2099-01-02",
        goal: "'week', 'runs', 3",
      }),
    );
    await migrate();

    expect(
      await rows(
        "SELECT id, rhythm_kind, goal_period, every_weeks, goal_unit, goal_amount::float AS amount, active_from::text FROM plan ORDER BY id",
      ),
    ).toEqual([
      {
        id: 1,
        rhythm_kind: "frequency",
        goal_period: "week",
        every_weeks: 1,
        goal_unit: "times",
        amount: 3,
        active_from: "2099-01-05",
      },
      {
        id: 2,
        rhythm_kind: "frequency",
        goal_period: "week",
        every_weeks: 1,
        goal_unit: "pages",
        amount: 100,
        active_from: LONG_AGO,
      },
      {
        id: 3,
        rhythm_kind: "frequency",
        goal_period: "month",
        every_weeks: 1,
        goal_unit: "kilometres",
        amount: 40.5,
        active_from: LONG_AGO,
      },
    ]);
    expect(await single("SELECT goal_unit FROM plan_occurrence")).toBe("runs");
  });

  it("keeps every settled occurrence and forgets only what was postponed on a converted plan", async () => {
    await client.query(TUESDAY_EVENING);
    await client.query(everyDays(2, 10));
    await client.query(
      occurrence(1, "2026-12-01", "done", { doneOn: "2026-12-01" }),
    );
    await client.query(
      occurrence(1, "2026-12-08", "postponed", { plannedOn: "2026-12-09" }),
    );
    await client.query(
      occurrence(2, "2026-11-20", "done", { doneOn: "2026-11-21" }),
    );
    await client.query(occurrence(2, "2026-11-30", "declined"));
    await client.query(
      occurrence(2, "2026-12-10", "missed", { windowEnd: "2026-12-13" }),
    );
    await client.query(
      occurrence(2, "2026-12-20", "postponed", { plannedOn: "2026-12-22" }),
    );
    await migrate();

    expect(
      await rows(
        "SELECT plan_id, due_on::text, state FROM plan_occurrence ORDER BY plan_id, due_on",
      ),
    ).toEqual([
      { plan_id: 1, due_on: "2026-12-01", state: "done" },
      { plan_id: 1, due_on: "2026-12-08", state: "postponed" },
      { plan_id: 2, due_on: "2026-11-20", state: "done" },
      { plan_id: 2, due_on: "2026-11-30", state: "declined" },
      { plan_id: 2, due_on: "2026-12-10", state: "missed" },
    ]);
  });

  it("accepts the category other, and refuses a rhythm outside the two kinds", async () => {
    await migrate();
    const frequency = (id: number, columns: string, values: string): string =>
      `INSERT INTO plan (id, category, name, rhythm_kind, weekdays, active_from, ${columns}) VALUES (${String(id)}, 'other', 'Stretching', 'frequency', '{}', '2026-12-01', ${values})`;

    expect(
      await refused(
        frequency(
          1,
          "goal_period, goal_unit, goal_amount",
          "'week', 'times', 3",
        ),
      ),
    ).toBe(false);
    expect(
      await refused(
        frequency(
          2,
          "goal_period, goal_unit, goal_amount, every_weeks",
          "'week', 'times', 1, 5",
        ),
      ),
    ).toBe(true);
    expect(
      await refused(
        frequency(
          3,
          "goal_period, goal_unit, goal_amount, every_weeks",
          "'month', 'times', 1, 2",
        ),
      ),
    ).toBe(true);
    expect(
      await refused(
        frequency(
          4,
          "goal_period, goal_unit, goal_amount",
          "'week', 'runs', 3",
        ),
      ),
    ).toBe(true);
    expect(
      await refused(
        frequency(
          5,
          "goal_period, goal_unit, goal_amount, ends_on",
          "'week', 'times', 3, '2027-01-01'",
        ),
      ),
    ).toBe(true);
    expect(
      await refused(
        "INSERT INTO plan (id, category, name, rhythm_kind, weekdays, active_from) VALUES (6, 'home', 'Old', 'interval', '{}', '2026-12-01')",
      ),
    ).toBe(true);
    expect(
      await refused(
        "INSERT INTO plan (id, category, name, rhythm_kind, weekdays, every_weeks, ends_on, active_from) VALUES (7, 'home', 'Bins', 'weekdays', '{1}', 2, '2027-03-01', '2026-12-01')",
      ),
    ).toBe(false);
  });
});
