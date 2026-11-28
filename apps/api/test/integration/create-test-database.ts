import { Client } from "pg";
import { withUtcSession } from "../../src/infrastructure/database/utc-session.ts";
import {
  POSTGRES_ADMINISTRATIVE_DATABASE,
  databaseNameOf,
  requireTestDatabaseUrl,
  withDatabaseName,
} from "./test-database-url.ts";

export async function createTestDatabaseIfMissing(
  testDatabaseUrl: string,
): Promise<void> {
  const name = databaseNameOf(requireTestDatabaseUrl(testDatabaseUrl));
  const client = new Client({
    connectionString: withUtcSession(
      withDatabaseName(testDatabaseUrl, POSTGRES_ADMINISTRATIVE_DATABASE),
    ),
  });
  await client.connect();
  try {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name],
    );
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE "${name}"`);
      console.log(`Created the test database ${name}`);
    }
  } finally {
    await client.end();
  }
}
