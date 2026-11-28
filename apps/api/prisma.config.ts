import { defineConfig, env } from "prisma/config";
import { withUtcSession } from "./src/infrastructure/database/utc-session.js";
import { loadRootEnvironmentFile } from "./src/interface/configuration/root-environment-file.js";

loadRootEnvironmentFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: withUtcSession(env("DATABASE_URL")),
  },
});
