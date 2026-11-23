import { type BackupKind } from "../src/domain/backups/backup-name.ts";
import {
  operationsContext,
  parseArguments,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import { rotateBackups, takeBackup } from "./operations/backup-store.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";

export async function backupNow(
  args: readonly string[],
  kind: BackupKind = "manual",
): Promise<void> {
  const { environment, client } = operationsContext();
  const { positional } = parseArguments(args, []);
  const database = requireDatabaseName(
    positional[0] ?? databaseNameOfUrl(environment.databaseUrl),
  );
  console.log(`Backing up the database ${database}…`);
  const taken = await takeBackup({
    client,
    database,
    backupsFolder: environment.backupsFolder,
    overridesFolder: environment.overridesFolder,
    kind,
    version: environment.version,
    now: new Date(),
  });
  console.log(
    `Backup ${taken.name} written to ${taken.folder} (${sizeText(taken.sizeBytes)}).`,
  );
  const removed = await rotateBackups(
    environment.backupsFolder,
    environment.timeZone,
  );
  for (const name of removed) {
    console.log(
      `Removed ${name}, beyond the retention of 7 daily, 4 weekly and 12 monthly backups.`,
    );
  }
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => backupNow(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
