import { defineConfig, env } from "prisma/config";
import { announcePrismaTarget } from "./scripts/database-target.js";
import { withUtcSession } from "./src/infrastructure/database/utc-session.js";
import { loadRootEnvironmentFile } from "./src/interface/configuration/root-environment-file.js";

const PRISMA_ARGUMENTS = process.argv.slice(2);

loadRootEnvironmentFile();

const databaseUrl = env("DATABASE_URL");
announcePrismaTarget(databaseUrl, PRISMA_ARGUMENTS, (line) => {
  console.error(line);
});

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: withUtcSession(databaseUrl),
  },
});
