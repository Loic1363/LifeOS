import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";
import { loadRootEnvironmentFile } from "./src/interface/configuration/root-environment-file.js";
import {
  FILES_VARIABLES_KEPT_EMPTY,
  keepFilesVariablesEmpty,
} from "./test/files-test-environment.js";
import { resolveTestDatabaseUrl } from "./test/integration/test-database-url.js";

loadRootEnvironmentFile();
keepFilesVariablesEmpty(process.env);

const testDatabaseUrl = resolveTestDatabaseUrl(process.env["DATABASE_URL"]);
process.env["DATABASE_URL"] = testDatabaseUrl;

export default defineConfig({
  plugins: [swc.vite({ module: { type: "es6" } })],
  test: {
    environment: "node",
    include: [
      "src/**/*.integration.spec.ts",
      "scripts/**/*.integration.spec.ts",
    ],
    globalSetup: ["test/integration/global-setup.ts"],
    env: { DATABASE_URL: testDatabaseUrl, ...FILES_VARIABLES_KEPT_EMPTY },
    fileParallelism: false,
  },
});
