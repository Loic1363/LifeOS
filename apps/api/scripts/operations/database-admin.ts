import {
  MAINTENANCE_DATABASE,
  quotedIdentifier,
  quotedLiteral,
} from "./database-names.ts";
import type { RowCounts } from "./dump-rows.ts";
import type { PostgresClient } from "./postgres-client.ts";
import { runCapturing, runFromGzipFile } from "./processes.ts";

export interface MigrationLevel {
  readonly latest: string | null;
  readonly applied: number;
}

const QUIET_QUERY = ["--no-psqlrc", "--tuples-only", "--no-align", "--quiet"];
const STOP_ON_ERROR = ["--set", "ON_ERROR_STOP=1"];
const FIELD_SEPARATOR = "\t";

export async function query(
  client: PostgresClient,
  database: string,
  sql: string,
  readOnly = false,
): Promise<string[]> {
  const output = await runCapturing(
    client.invocation(
      "psql",
      database,
      [
        ...QUIET_QUERY,
        ...STOP_ON_ERROR,
        "--field-separator",
        FIELD_SEPARATOR,
        "--command",
        sql,
      ],
      { readOnly },
    ),
  );
  return output
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line !== "");
}

function administer(client: PostgresClient, sql: string): Promise<string[]> {
  return query(client, MAINTENANCE_DATABASE, sql);
}

export async function databaseExists(
  client: PostgresClient,
  name: string,
): Promise<boolean> {
  const rows = await administer(
    client,
    `SELECT 1 FROM pg_database WHERE datname = ${quotedLiteral(name)}`,
  );
  return rows.length > 0;
}

export async function createDatabase(
  client: PostgresClient,
  name: string,
): Promise<void> {
  await administer(client, `CREATE DATABASE ${quotedIdentifier(name)}`);
}

export async function dropDatabase(
  client: PostgresClient,
  name: string,
): Promise<void> {
  await administer(
    client,
    `DROP DATABASE IF EXISTS ${quotedIdentifier(name)} WITH (FORCE)`,
  );
}

export async function renameDatabase(
  client: PostgresClient,
  from: string,
  to: string,
): Promise<void> {
  await administer(
    client,
    `ALTER DATABASE ${quotedIdentifier(from)} WITH ALLOW_CONNECTIONS false`,
  );
  await administer(
    client,
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = ${quotedLiteral(from)} AND pid <> pg_backend_pid()`,
  );
  await administer(
    client,
    `ALTER DATABASE ${quotedIdentifier(from)} RENAME TO ${quotedIdentifier(to)}`,
  );
  await administer(
    client,
    `ALTER DATABASE ${quotedIdentifier(to)} WITH ALLOW_CONNECTIONS true`,
  );
}

export async function tablesOf(
  client: PostgresClient,
  database: string,
): Promise<string[]> {
  return query(
    client,
    database,
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    true,
  );
}

export async function rowCountsOf(
  client: PostgresClient,
  database: string,
): Promise<RowCounts> {
  const tables = await tablesOf(client, database);
  if (tables.length === 0) {
    return new Map();
  }
  const sql = tables
    .map(
      (table) =>
        `SELECT ${quotedLiteral(table)}, count(*) FROM public.${quotedIdentifier(table)}`,
    )
    .join(" UNION ALL ");
  const rows = await query(client, database, sql, true);
  return new Map(
    rows.map((row) => {
      const [table = "", count = "0"] = row.split(FIELD_SEPARATOR);
      return [table, Number(count)];
    }),
  );
}

export async function migrationLevelOf(
  client: PostgresClient,
  database: string,
): Promise<MigrationLevel> {
  const tables = await tablesOf(client, database);
  if (!tables.includes("_prisma_migrations")) {
    return { latest: null, applied: 0 };
  }
  const [row = ""] = await query(
    client,
    database,
    `SELECT coalesce(max(migration_name), ''), count(*) FROM public."_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
    true,
  );
  const [latest = "", applied = "0"] = row.split(FIELD_SEPARATOR);
  return { latest: latest === "" ? null : latest, applied: Number(applied) };
}

export async function appliedMigrationsOf(
  client: PostgresClient,
  database: string,
): Promise<string[]> {
  const tables = await tablesOf(client, database);
  if (!tables.includes("_prisma_migrations")) {
    return [];
  }
  return query(
    client,
    database,
    `SELECT migration_name FROM public."_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name`,
    true,
  );
}

const INSTANTS_RECORD_TABLE = "instant_correction";

export async function instantsAreSettled(
  client: PostgresClient,
  database: string,
): Promise<boolean> {
  const tables = await tablesOf(client, database);
  if (!tables.includes(INSTANTS_RECORD_TABLE)) {
    return false;
  }
  const rows = await query(
    client,
    database,
    `SELECT 1 FROM public.${quotedIdentifier(INSTANTS_RECORD_TABLE)}`,
    true,
  );
  return rows.length > 0;
}

export async function loadDump(
  client: PostgresClient,
  database: string,
  dumpFile: string,
): Promise<void> {
  await runFromGzipFile(
    client.invocation("psql", database, [
      "--no-psqlrc",
      "--quiet",
      ...STOP_ON_ERROR,
      "--single-transaction",
    ]),
    dumpFile,
  );
}

export interface Patience {
  readonly attempts: number;
  readonly pauseMs: number;
}

export const DATABASE_START_PATIENCE: Patience = {
  attempts: 30,
  pauseMs: 2000,
};

export async function waitUntilReachable(
  client: PostgresClient,
  database: string,
  patience: Patience = DATABASE_START_PATIENCE,
): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await query(client, database, "SELECT 1", true);
      return;
    } catch (error) {
      if (attempt >= patience.attempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, patience.pauseMs));
    }
  }
}
