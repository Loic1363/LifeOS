import { setTimeout as pause } from "node:timers/promises";
import { Client } from "pg";
import { withUtcSession } from "../../src/infrastructure/database/utc-session.ts";
import {
  PREVIEW_DATABASE,
  administrativeUrlOf,
  requirePreviewDatabaseUrl,
} from "./preview-database.ts";

const RETRY_PAUSE_MS = 1000;
export const SERVER_WAIT_MS = 60_000;

async function withAdministrativeClient<T>(
  previewUrl: string,
  work: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client({
    connectionString: withUtcSession(administrativeUrlOf(previewUrl)),
  });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

export async function waitForDatabaseServer(
  previewUrl: string,
  waitMs: number = SERVER_WAIT_MS,
): Promise<void> {
  administrativeUrlOf(previewUrl);
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      await withAdministrativeClient(previewUrl, (client) =>
        client.query("SELECT 1"),
      );
      return;
    } catch (error) {
      if (Date.now() >= deadline) {
        throw new Error(
          `The database server does not accept connections: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      await pause(RETRY_PAUSE_MS);
    }
  }
}

export async function createPreviewDatabaseIfMissing(
  previewUrl: string,
): Promise<boolean> {
  requirePreviewDatabaseUrl(previewUrl);
  return withAdministrativeClient(previewUrl, async (client) => {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [PREVIEW_DATABASE],
    );
    if (existing.rowCount !== 0) {
      return false;
    }
    await client.query(`CREATE DATABASE "${PREVIEW_DATABASE}"`);
    return true;
  });
}

export async function recreatePreviewDatabase(
  previewUrl: string,
): Promise<void> {
  requirePreviewDatabaseUrl(previewUrl);
  await withAdministrativeClient(previewUrl, async (client) => {
    await client.query(
      `DROP DATABASE IF EXISTS "${PREVIEW_DATABASE}" WITH (FORCE)`,
    );
    await client.query(`CREATE DATABASE "${PREVIEW_DATABASE}"`);
  });
}
