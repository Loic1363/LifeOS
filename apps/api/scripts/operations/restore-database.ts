import {
  createDatabase,
  databaseExists,
  dropDatabase,
  loadDump,
  renameDatabase,
  rowCountsOf,
  tablesOf,
} from "./database-admin.ts";
import { incomingNameOf, replacedNameOf } from "./database-names.ts";
import {
  type CountDifference,
  type RowCounts,
  differencesBetween,
  rowCountsOfDumpFile,
} from "./dump-rows.ts";
import type { PostgresClient } from "./postgres-client.ts";

export class RowCountMismatch extends Error {
  readonly differences: readonly CountDifference[];

  constructor(database: string, differences: readonly CountDifference[]) {
    super(
      [
        `The row counts of ${database} differ from the dump; ${database} is kept for inspection:`,
        ...differences.map(
          (row) =>
            `  ${row.table}: ${String(row.inDump ?? "absent")} in the dump, ${String(row.inDatabase ?? "absent")} in the database`,
        ),
      ].join("\n"),
    );
    this.differences = differences;
  }
}

export async function loadAndCheck(
  client: PostgresClient,
  database: string,
  dumpFile: string,
): Promise<RowCounts> {
  await dropDatabase(client, database);
  await createDatabase(client, database);
  await loadDump(client, database, dumpFile);
  const expected = await rowCountsOfDumpFile(dumpFile);
  const differences = differencesBetween(
    expected,
    await rowCountsOf(client, database),
  );
  if (differences.length > 0) {
    throw new RowCountMismatch(database, differences);
  }
  return expected;
}

export type ReplacedFate = "kept" | "dropped";

export interface RestoreRequest {
  readonly client: PostgresClient;
  readonly target: string;
  readonly dumpFile: string;
  readonly now: Date;
  readonly dropReplaced: (replacedHeldTables: boolean) => boolean;
}

export interface RestoreOutcome {
  readonly counts: RowCounts;
  readonly replaced: {
    readonly name: string;
    readonly fate: ReplacedFate;
  } | null;
}

export async function restoreWithSwap(
  request: RestoreRequest,
): Promise<RestoreOutcome> {
  const { client, target } = request;
  const incoming = incomingNameOf(target);
  const counts = await loadAndCheck(client, incoming, request.dumpFile);
  if (!(await databaseExists(client, target))) {
    await renameDatabase(client, incoming, target);
    return { counts, replaced: null };
  }
  const heldTables = (await tablesOf(client, target)).length > 0;
  const replaced = replacedNameOf(target, request.now);
  await renameDatabase(client, target, replaced);
  try {
    await renameDatabase(client, incoming, target);
  } catch (error) {
    await renameDatabase(client, replaced, target);
    throw error;
  }
  if (request.dropReplaced(heldTables)) {
    await dropDatabase(client, replaced);
    return { counts, replaced: { name: replaced, fate: "dropped" } };
  }
  return { counts, replaced: { name: replaced, fate: "kept" } };
}

export function totalRows(counts: RowCounts): number {
  return [...counts.values()].reduce((total, count) => total + count, 0);
}
