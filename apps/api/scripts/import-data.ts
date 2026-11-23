import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { askForDatabaseName } from "./ask-for-database-name.ts";
import {
  operationsContext,
  parseArguments,
  runCommand,
} from "./operations/command-line.ts";
import { databaseExists, tablesOf } from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";
import { restoreWithSwap, totalRows } from "./operations/restore-database.ts";

export async function importData(args: readonly string[]): Promise<void> {
  const { environment, client } = operationsContext();
  const { positional } = parseArguments(args, []);
  const [fileArgument, databaseArgument] = positional;
  if (fileArgument === undefined) {
    throw new Error(
      "Name the export file to import: data:import <file> [database]",
    );
  }
  const file = resolve(fileArgument);
  if (!existsSync(file)) {
    throw new Error(`There is no file ${file}`);
  }
  const target = requireDatabaseName(
    databaseArgument ?? databaseNameOfUrl(environment.databaseUrl),
  );
  if (
    (await databaseExists(client, target)) &&
    (await tablesOf(client, target)).length > 0
  ) {
    throw new Error(
      `${target} already holds tables. The import is for a first install only; use backup:restore to replace data.`,
    );
  }
  const confirmed = await askForDatabaseName(
    `This loads ${file} into the empty database "${target}".\nType the database name to confirm: `,
    target,
  );
  if (!confirmed) {
    console.log("Nothing was changed: the name did not match.");
    process.exitCode = 1;
    return;
  }
  const outcome = await restoreWithSwap({
    client,
    target,
    dumpFile: file,
    now: new Date(),
    dropReplaced: (heldTables) => !heldTables,
  });
  console.log(
    `${target} now holds the imported data: ${String(outcome.counts.size)} tables, ${String(totalRows(outcome.counts))} rows, every count equal to the export.`,
  );
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => importData(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
