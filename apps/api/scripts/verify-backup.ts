import { chosenBackup, databaseFileOf } from "./operations/backup-store.ts";
import {
  operationsContext,
  parseArguments,
  runCommand,
} from "./operations/command-line.ts";
import { dropDatabase } from "./operations/database-admin.ts";
import { VERIFY_DATABASE } from "./operations/database-names.ts";
import { loadAndCheck, totalRows } from "./operations/restore-database.ts";

export async function verifyBackup(args: readonly string[]): Promise<void> {
  const { environment, client } = operationsContext();
  const { positional } = parseArguments(args, []);
  const backup = await chosenBackup(environment.backupsFolder, positional[0]);
  console.log(`Restoring ${backup.name} into ${VERIFY_DATABASE}…`);
  const counts = await loadAndCheck(
    client,
    VERIFY_DATABASE,
    databaseFileOf(environment.backupsFolder, backup),
  );
  for (const [table, rows] of [...counts].sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    console.log(`  ${table.padEnd(36)} ${String(rows).padStart(8)}`);
  }
  await dropDatabase(client, VERIFY_DATABASE);
  console.log(
    `The backup ${backup.name} restores: ${String(counts.size)} tables and ${String(totalRows(counts))} rows, each count equal to the dump. ${VERIFY_DATABASE} was dropped.`,
  );
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => verifyBackup(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
