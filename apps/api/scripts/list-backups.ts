import {
  localTimeText,
  operationsContext,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import { listBackups } from "./operations/backup-store.ts";

export async function listAllBackups(): Promise<void> {
  const { environment } = operationsContext();
  const backups = await listBackups(environment.backupsFolder);
  if (backups.length === 0) {
    console.log(`There is no backup in ${environment.backupsFolder}.`);
    return;
  }
  console.log(
    `Backups in ${environment.backupsFolder}, newest first (${environment.timeZone}):`,
  );
  for (const backup of backups) {
    console.log(
      [
        backup.name.padEnd(48),
        localTimeText(backup.createdAt, environment.timeZone),
        backup.kind.padEnd(13),
        sizeText(backup.sizeBytes).padStart(9),
      ].join("  "),
    );
  }
}

export function run(): Promise<void> {
  return runCommand(() => listAllBackups());
}

if (import.meta.main) {
  await run();
}
