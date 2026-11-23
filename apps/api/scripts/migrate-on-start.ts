import { fileURLToPath } from "node:url";
import { applyMigrations } from "./apply-migrations.ts";
import { rotateBackups, takeBackup } from "./operations/backup-store.ts";
import {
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
import {
  migrationFoldersIn,
  migrationPlan,
} from "./operations/migration-plan.ts";

const MIGRATIONS = fileURLToPath(
  new URL("../prisma/migrations", import.meta.url),
);

export async function migrateOnStart(): Promise<void> {
  const { environment, client } = operationsContext();
  const database = requireDatabaseName(
    databaseNameOfUrl(environment.databaseUrl),
  );
  await waitUntilReachable(client, database);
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
    return;
  }
  console.log(
    `Version ${environment.version} has ${String(plan.pending.length)} migration(s) to apply: ${plan.pending.join(", ")}`,
  );
  if ((await tablesOf(client, database)).length > 0) {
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
}

export function run(): Promise<void> {
  return runCommand(() => migrateOnStart());
}

if (import.meta.main) {
  await run();
}
