import type { DemoDataSummary } from "../src/application/demo/demo-data-summary.ts";
import {
  TEST_DATABASE_SUFFIX,
  databaseNameOf,
  withDatabaseName,
} from "../test/integration/test-database-url.ts";

type Environment = Readonly<Record<string, string | undefined>>;

const MINUS_SIGN = "−";

export interface DemoSeedPlan {
  readonly databaseName: string;
  readonly databaseUrl: string;
}

const DATABASE_NAME = /^[A-Za-z0-9_]+$/;

export function seedCommandFor(databaseName: string): string {
  return `npm run db:seed -- ${databaseName}`;
}

export function planDemoSeed(
  environment: Environment,
  requestedName?: string,
): DemoSeedPlan {
  if (environment["NODE_ENV"] === "production") {
    throw new Error("db:seed refuses to run when NODE_ENV is production");
  }
  const configuredUrl = environment["DATABASE_URL"]?.trim();
  if (!configuredUrl) {
    throw new Error("DATABASE_URL must be set in the root .env file");
  }
  const configuredName = databaseNameOf(configuredUrl);
  const requested = requestedName?.trim() ?? "";
  const databaseName = requested === "" ? configuredName : requested;
  if (!DATABASE_NAME.test(databaseName)) {
    throw new Error(
      "db:seed takes a database name made of letters, digits and underscores",
    );
  }
  if (!databaseName.endsWith(TEST_DATABASE_SUFFIX)) {
    const testName = configuredName.endsWith(TEST_DATABASE_SUFFIX)
      ? configuredName
      : `${configuredName}${TEST_DATABASE_SUFFIX}`;
    throw new Error(
      `db:seed refuses to write demo data into ${databaseName}: it only seeds a database whose name ends with ${TEST_DATABASE_SUFFIX}. Run "${seedCommandFor(testName)}".`,
    );
  }
  return {
    databaseName,
    databaseUrl: withDatabaseName(configuredUrl, databaseName),
  };
}

export function replacementQuestion(databaseName: string): string {
  return `The database "${databaseName}" already holds logged days, goals, Garmin data, calendar events, learning data, vocabulary, workouts or plans. The demo data replaces all of them.\nType the database name to confirm: `;
}

function signed(value: number): string {
  return value < 0 ? `${MINUS_SIGN}${String(-value)}` : String(value);
}

function orNone(value: number | string | null, unit = ""): string {
  return value === null ? "none" : `${String(value)}${unit}`;
}

export function formatDemoSummary(
  databaseName: string,
  summary: DemoDataSummary,
): string {
  const { goals } = summary;
  const weeklyChange =
    goals.weeklyWeightChangeKg === null
      ? "none"
      : `${signed(goals.weeklyWeightChangeKg)} kg`;
  return [
    `Demo data written to ${databaseName}:`,
    `  Days written: ${String(summary.daysWritten)}, from ${summary.firstDate} to ${summary.lastDate}`,
    `  First weight: ${String(summary.firstWeight.weightKg)} kg on ${summary.firstWeight.date}`,
    `  Last weight: ${String(summary.lastWeight.weightKg)} kg on ${summary.lastWeight.date}`,
    `  Goals: alcohol ${orNone(goals.weeklyDrinkLimit, " drinks")} at most and ${orNone(goals.weeklyAlcoholFreeDays, " alcohol-free days")} a week, running ${orNone(goals.weeklyRunningKm, " km")} a week, weight change ${weeklyChange} a week`,
    `  Weight plan: ${orNone(goals.planStartWeightKg, " kg")} on ${orNone(goals.planStartDate)} to ${orNone(goals.targetWeightKg, " kg")} on ${orNone(goals.targetWeightDate)}`,
    `  Garmin: ${String(summary.garmin.dailySummaries)} daily summaries, ${String(summary.garmin.nights)} nights, ${String(summary.garmin.runs)} runs`,
    `  Calendar: "${summary.calendar.name}" alone, with ${String(summary.calendar.events)} events`,
    `  Learning: ${summary.learning.series} with ${String(summary.learning.episodes)} episodes and ${String(summary.learning.viewings)} viewings, ${String(summary.learning.books)} books, ${String(summary.learning.videos)} videos`,
    `  Vocabulary: ${String(summary.vocabulary.words)} words with ${String(summary.vocabulary.senses)} senses and ${String(summary.vocabulary.sightings)} sightings`,
    `  Gym: ${String(summary.gym.routines)} routines, ${String(summary.gym.workouts)} workouts with ${String(summary.gym.sets)} sets`,
    `  Routines: ${String(summary.plans.plans)} routines with ${String(summary.plans.occurrences)} occurrences done, declined, postponed or missed`,
  ].join("\n");
}
