import { operationsContext, runCommand } from "./operations/command-line.ts";
import { databaseExists, dropDatabase } from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  isReplacedNameOf,
  requireDatabaseName,
} from "./operations/database-names.ts";

export function dropRefusal(
  target: string,
  name: string | undefined,
): string | null {
  if (name === undefined) {
    return `Name the database a restore kept aside, such as ${target}_before_20261125143000`;
  }
  return isReplacedNameOf(target, name)
    ? null
    : `"${name}" is not a database a restore of ${target} kept aside: nothing was dropped.`;
}

export async function dropReplacedDatabase(
  args: readonly string[],
): Promise<void> {
  const { environment, client } = operationsContext();
  const target = requireDatabaseName(
    databaseNameOfUrl(environment.databaseUrl),
  );
  const [name] = args;
  const refusal = dropRefusal(target, name);
  if (refusal !== null || name === undefined) {
    throw new Error(refusal ?? "Nothing was dropped.");
  }
  if (!(await databaseExists(client, name))) {
    console.log(`There is no database ${name}: nothing to drop.`);
    return;
  }
  await dropDatabase(client, name);
  console.log(`Dropped ${name}, kept aside by a restore.`);
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => dropReplacedDatabase(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
