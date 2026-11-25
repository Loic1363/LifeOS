import { operationsContext, runCommand } from "./operations/command-line.ts";
import {
  migrationLevelOf,
  waitUntilReachable,
} from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";

export async function printMigrationLevel(): Promise<void> {
  const { environment, client } = operationsContext();
  const database = requireDatabaseName(
    databaseNameOfUrl(environment.databaseUrl),
  );
  await waitUntilReachable(client, database);
  console.log(JSON.stringify(await migrationLevelOf(client, database)));
}

export function run(): Promise<void> {
  return runCommand(() => printMigrationLevel());
}

if (import.meta.main) {
  await run();
}
