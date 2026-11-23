import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  operationsContext,
  parseArguments,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import { dumpDatabase } from "./operations/backup-store.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";
import { rowCountsOfDumpFile } from "./operations/dump-rows.ts";
import { totalRows } from "./operations/restore-database.ts";

export function exportFileName(database: string, instant: Date): string {
  const stamp = instant.toISOString().slice(0, 19).replaceAll(":", "-");
  return `${database}-export-${stamp}Z.sql.gz`;
}

export async function exportData(args: readonly string[]): Promise<void> {
  const { environment, client } = operationsContext();
  const { positional } = parseArguments(args, []);
  const database = requireDatabaseName(
    positional[0] ?? databaseNameOfUrl(environment.databaseUrl),
  );
  await mkdir(environment.exportsFolder, { recursive: true });
  const file = join(
    environment.exportsFolder,
    exportFileName(database, new Date()),
  );
  console.log(`Exporting ${database}, read-only…`);
  await dumpDatabase(client, database, file);
  const counts = await rowCountsOfDumpFile(file);
  console.log(
    `Wrote ${file} (${sizeText((await stat(file)).size)}): ${String(counts.size)} tables, ${String(totalRows(counts))} rows.`,
  );
  console.log(
    "Copy it to the Raspberry Pi and import it as docs/operations/raspberry-pi.md explains.",
  );
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => exportData(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
