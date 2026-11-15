import { defineConfig, env } from "prisma/config";
import { loadRootEnvironmentFile } from "./src/interface/configuration/root-environment-file.js";

loadRootEnvironmentFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
