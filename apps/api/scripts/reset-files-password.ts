import { Client } from "pg";
import { withUtcSession } from "../src/infrastructure/database/utc-session.ts";
import { loadRootEnvironmentFile } from "../src/interface/configuration/root-environment-file.ts";
import { databaseNameOf } from "../test/integration/test-database-url.ts";
import { askForPasswordTwice } from "./ask-for-password.ts";
import {
  MISSING_TABLES_MESSAGE,
  isMissingTable,
  resetFilesPassword,
  resetReport,
  typedPasswordFault,
} from "./files-password-reset.ts";

function refuse(message: string): void {
  console.error(message);
  console.error("Nothing was changed.");
  process.exitCode = 1;
}

async function store(databaseUrl: string, password: string): Promise<void> {
  const client = new Client({
    connectionString: withUtcSession(databaseUrl),
  });
  await client.connect();
  try {
    await resetFilesPassword(client, password);
    console.log(resetReport(databaseNameOf(databaseUrl)));
  } catch (error) {
    if (!isMissingTable(error)) {
      throw error;
    }
    refuse(MISSING_TABLES_MESSAGE);
  } finally {
    await client.end();
  }
}

async function resetPassword(): Promise<void> {
  loadRootEnvironmentFile();
  const databaseUrl = process.env["DATABASE_URL"]?.trim();
  if (!databaseUrl) {
    refuse("DATABASE_URL must be set in the root .env file.");
    return;
  }
  console.log(
    `This replaces the Files password of the database ${databaseNameOf(databaseUrl)}.`,
  );
  const [first, second] = await askForPasswordTwice();
  const fault = typedPasswordFault(first, second);
  if (fault !== null) {
    refuse(fault);
    return;
  }
  await store(databaseUrl, first);
}

export async function run(): Promise<void> {
  await resetPassword();
}

if (import.meta.main) {
  await run();
}
