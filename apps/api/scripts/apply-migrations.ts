import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);

const API_DIRECTORY = fileURLToPath(new URL("..", import.meta.url));
const PRISMA_CLI = fileURLToPath(
  new URL("../../../node_modules/prisma/build/index.js", import.meta.url),
);

export async function applyMigrations(databaseUrl: string): Promise<void> {
  const { stdout } = await run(
    process.execPath,
    [PRISMA_CLI, "migrate", "deploy"],
    {
      cwd: API_DIRECTORY,
      env: { ...process.env, DATABASE_URL: databaseUrl },
    },
  );
  console.log(stdout.trim());
}
