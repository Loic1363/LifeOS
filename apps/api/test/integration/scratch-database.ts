import { Client, type QueryResultRow } from "pg";
import { withUtcSession } from "../../src/infrastructure/database/utc-session.js";
import {
  POSTGRES_ADMINISTRATIVE_DATABASE,
  TEST_DATABASE_SUFFIX,
  withDatabaseName,
} from "./test-database-url.js";
import { testDatabaseUrl } from "./test-database.js";

const SCRATCH_NAME = /^[a-z][a-z0-9_]{0,62}$/;

export interface ScratchOptions {
  readonly template?: string;
  readonly sessionTimeZone?: string;
}

function requireScratchName(name: string): string {
  if (!SCRATCH_NAME.test(name) || !name.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `A scratch database needs a lower-case name ending with ${TEST_DATABASE_SUFFIX}, not "${name}"`,
    );
  }
  return name;
}

export function scratchDatabaseUrl(name: string): string {
  return withDatabaseName(testDatabaseUrl(), requireScratchName(name));
}

async function administer(statements: readonly string[]): Promise<void> {
  const client = new Client({
    connectionString: withUtcSession(
      withDatabaseName(testDatabaseUrl(), POSTGRES_ADMINISTRATIVE_DATABASE),
    ),
  });
  await client.connect();
  try {
    for (const statement of statements) {
      await client.query(statement);
    }
  } finally {
    await client.end();
  }
}

export async function dropScratchDatabase(name: string): Promise<void> {
  await administer([
    `DROP DATABASE IF EXISTS "${requireScratchName(name)}" WITH (FORCE)`,
  ]);
}

export async function createScratchDatabase(
  name: string,
  options: ScratchOptions = {},
): Promise<string> {
  const database = requireScratchName(name);
  const template =
    options.template === undefined
      ? ""
      : ` TEMPLATE "${requireScratchName(options.template)}"`;
  await administer([
    `DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`,
    `CREATE DATABASE "${database}"${template}`,
    ...(options.sessionTimeZone === undefined
      ? []
      : [
          `ALTER DATABASE "${database}" SET timezone TO '${options.sessionTimeZone.replaceAll("'", "''")}'`,
        ]),
  ]);
  return scratchDatabaseUrl(database);
}

export async function rowsInUtc<Row extends QueryResultRow>(
  databaseUrl: string,
  sql: string,
  values: readonly unknown[] = [],
): Promise<Row[]> {
  const client = new Client({ connectionString: withUtcSession(databaseUrl) });
  await client.connect();
  try {
    return (await client.query<Row>(sql, [...values])).rows;
  } finally {
    await client.end();
  }
}

export async function tableHashes(
  databaseUrl: string,
): Promise<Record<string, string>> {
  const tables = await rowsInUtc<{ name: string }>(
    databaseUrl,
    "SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
  );
  const hashes: Record<string, string> = {};
  for (const { name } of tables) {
    const [row] = await rowsInUtc<{ hash: string }>(
      databaseUrl,
      `SELECT md5(coalesce(string_agg(content::text, E'\\n' ORDER BY content::text), '')) AS hash FROM "${name.replaceAll('"', '""')}" AS content`,
    );
    hashes[name] = row?.hash ?? "";
  }
  return hashes;
}
