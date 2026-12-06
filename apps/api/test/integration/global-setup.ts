import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { announceDatabaseTarget } from "../../scripts/database-target.js";
import { createTestDatabaseIfMissing } from "./create-test-database.js";
import { requireTestDatabaseUrl } from "./test-database-url.js";

const run = promisify(execFile);

const API_DIRECTORY = fileURLToPath(new URL("../..", import.meta.url));
const PRISMA_CLI = fileURLToPath(
  new URL("../../../../node_modules/prisma/build/index.js", import.meta.url),
);

async function deployMigrations(testDatabaseUrl: string): Promise<void> {
  const { stdout } = await run(
    process.execPath,
    [PRISMA_CLI, "migrate", "deploy"],
    {
      cwd: API_DIRECTORY,
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    },
  );
  console.log(stdout.trim());
}

export default async function setup(): Promise<void> {
  const testDatabaseUrl = requireTestDatabaseUrl(process.env["DATABASE_URL"]);
  announceDatabaseTarget(testDatabaseUrl);
  await createTestDatabaseIfMissing(testDatabaseUrl);
  await deployMigrations(testDatabaseUrl);
}
