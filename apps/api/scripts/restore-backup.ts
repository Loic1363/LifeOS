import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { askForDatabaseName } from "./ask-for-database-name.ts";
import {
  chosenBackup,
  databaseFileOf,
  extractOverrides,
  overridesFileOf,
  takeBackup,
} from "./operations/backup-store.ts";
import {
  operationsContext,
  parseArguments,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import { databaseExists, tablesOf } from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  isTestDatabase,
  requireDatabaseName,
} from "./operations/database-names.ts";
import { restoreWithSwap, totalRows } from "./operations/restore-database.ts";

export const PRODUCTION_FLAG = "--production";

interface RestoreSource {
  readonly dumpFile: string;
  readonly overridesFile: string | null;
}

async function sourceOf(
  backupsFolder: string,
  backupOrFile: string,
): Promise<RestoreSource> {
  const file = resolve(backupOrFile);
  if (existsSync(file)) {
    return { dumpFile: file, overridesFile: null };
  }
  const backup = await chosenBackup(backupsFolder, backupOrFile);
  return {
    dumpFile: databaseFileOf(backupsFolder, backup),
    overridesFile: overridesFileOf(backupsFolder, backup),
  };
}

export function restoreRefusal(
  target: string,
  production: boolean,
): string | null {
  return isTestDatabase(target) || production
    ? null
    : `The restore refuses ${target}: its name does not end with _test. Add ${PRODUCTION_FLAG} to replace it, after a backup of it is taken.`;
}

export async function restoreBackup(args: readonly string[]): Promise<void> {
  const { environment, client } = operationsContext();
  const { positional, flags } = parseArguments(args, [PRODUCTION_FLAG]);
  const [backupOrFile, databaseArgument] = positional;
  if (backupOrFile === undefined) {
    throw new Error(
      `Name a backup or a dump file: db:restore -- <file or backup> <database> [${PRODUCTION_FLAG}]`,
    );
  }
  const production = flags.has(PRODUCTION_FLAG);
  const target = requireDatabaseName(
    databaseArgument ?? databaseNameOfUrl(environment.databaseUrl),
  );
  const refusal = restoreRefusal(target, production);
  if (refusal !== null) {
    throw new Error(refusal);
  }
  const source = await sourceOf(environment.backupsFolder, backupOrFile);
  const confirmed = await askForDatabaseName(
    `This replaces the database "${target}" with ${source.dumpFile}${production ? ", after a backup of it" : ""}.\nType the database name to confirm: `,
    target,
  );
  if (!confirmed) {
    console.log("Nothing was changed: the name did not match.");
    process.exitCode = 1;
    return;
  }
  if (
    production &&
    (await databaseExists(client, target)) &&
    (await tablesOf(client, target)).length > 0
  ) {
    console.log(`Backing up ${target} before the restore…`);
    const taken = await takeBackup({
      client,
      database: target,
      backupsFolder: environment.backupsFolder,
      overridesFolder: environment.overridesFolder,
      kind: "manual",
      version: environment.version,
      now: new Date(),
    }).catch((error: unknown) => {
      throw new Error(
        `The backup of ${target} failed, so nothing was restored: ${error instanceof Error ? error.message : String(error)}`,
      );
    });
    console.log(`Backup ${taken.name} written (${sizeText(taken.sizeBytes)}).`);
  }
  console.log(`Restoring into a new database, then checking its row counts…`);
  const outcome = await restoreWithSwap({
    client,
    target,
    dumpFile: source.dumpFile,
    now: new Date(),
    dropReplaced: (heldTables) => isTestDatabase(target) || !heldTables,
  });
  console.log(
    `${target} now holds the restored data: ${String(outcome.counts.size)} tables, ${String(totalRows(outcome.counts))} rows, every count equal to the dump.`,
  );
  if (outcome.replaced?.fate === "kept") {
    console.log(
      `The previous ${target} is kept as ${outcome.replaced.name}. Once you are satisfied, remove it with the SQL: DROP DATABASE "${outcome.replaced.name}";`,
    );
  }
  if (source.overridesFile !== null && environment.overridesFolder !== null) {
    await extractOverrides(source.overridesFile, environment.overridesFolder);
    console.log(
      `The config and artwork overrides of the backup were put back in ${environment.overridesFolder}.`,
    );
  }
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => restoreBackup(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
