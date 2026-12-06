import { fileURLToPath } from "node:url";
import { applyMigrations } from "./apply-migrations.ts";
import { announceDatabaseTarget } from "./database-target.ts";
import { rotateBackups, takeBackup } from "./operations/backup-store.ts";
import {
  type OperationsContext,
  operationsContext,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import {
  appliedMigrationsOf,
  tablesOf,
  waitUntilReachable,
} from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";
import { InstantsDoubt } from "./operations/instant-correction-rules.ts";
import { settleInstants } from "./operations/instant-correction.ts";
import {
  migrationFoldersIn,
  migrationPlan,
} from "./operations/migration-plan.ts";

const MIGRATIONS = fileURLToPath(
  new URL("../prisma/migrations", import.meta.url),
);

type DatabaseOrigin = "created-now" | "existed";

async function applyPendingMigrations(
  { environment, client }: OperationsContext,
  database: string,
): Promise<DatabaseOrigin> {
  const plan = migrationPlan(
    migrationFoldersIn(MIGRATIONS),
    await appliedMigrationsOf(client, database),
  );
  for (const name of plan.unknown) {
    console.warn(
      `The database holds the migration ${name}, which this version does not know.`,
    );
  }
  if (plan.pending.length === 0) {
    console.log(
      `The database ${database} is up to date for version ${environment.version}.`,
    );
    return "existed";
  }
  console.log(
    `Version ${environment.version} has ${String(plan.pending.length)} migration(s) to apply: ${plan.pending.join(", ")}`,
  );
  const origin: DatabaseOrigin =
    (await tablesOf(client, database)).length > 0 ? "existed" : "created-now";
  if (origin === "existed") {
    const taken = await takeBackup({
      client,
      database,
      backupsFolder: environment.backupsFolder,
      overridesFolder: environment.overridesFolder,
      kind: "pre-migration",
      version: environment.version,
      now: new Date(),
    });
    console.log(
      `Backup ${taken.name} taken before the migration (${sizeText(taken.sizeBytes)}).`,
    );
    await rotateBackups(environment.backupsFolder, environment.timeZone);
  } else {
    console.log(
      "The database is empty: no backup is needed before the first migration.",
    );
  }
  await applyMigrations(environment.databaseUrl);
  console.log(
    `The database ${database} is up to date for version ${environment.version}.`,
  );
  return origin;
}

export const LEFT_UNSETTLED =
  "Instants: no decision is recorded, so the API of this version does not start on this database. During an update, LifeOS goes back to the version before and restores its backup.";

async function settleInstantsOrLeaveUnsettled(
  databaseUrl: string,
  origin: DatabaseOrigin,
): Promise<void> {
  try {
    await settleInstants({
      databaseUrl,
      createdByThisVersion: origin === "created-now",
      say: (line) => {
        console.log(line);
      },
    });
  } catch (error) {
    if (!(error instanceof InstantsDoubt)) {
      throw error;
    }
    console.error(error.message);
    console.error(LEFT_UNSETTLED);
  }
}

export async function migrateOnStart(): Promise<void> {
  const context = operationsContext();
  announceDatabaseTarget(context.environment.databaseUrl);
  const database = requireDatabaseName(
    databaseNameOfUrl(context.environment.databaseUrl),
  );
  await waitUntilReachable(context.client, database);
  const origin = await applyPendingMigrations(context, database);
  await settleInstantsOrLeaveUnsettled(context.environment.databaseUrl, origin);
}

export function run(): Promise<void> {
  return runCommand(() => migrateOnStart());
}

if (import.meta.main) {
  await run();
}
