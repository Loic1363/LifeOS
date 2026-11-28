import swc from "unplugin-swc";
import { configDefaults, defineConfig } from "vitest/config";
import {
  FILES_VARIABLES_KEPT_EMPTY,
  keepFilesVariablesEmpty,
} from "./test/files-test-environment.js";

keepFilesVariablesEmpty(process.env);

export default defineConfig({
  plugins: [swc.vite({ module: { type: "es6" } })],
  test: {
    environment: "node",
    include: ["src/**/*.spec.ts", "test/**/*.spec.ts", "scripts/**/*.spec.ts"],
    exclude: [
      ...configDefaults.exclude,
      "src/**/*.integration.spec.ts",
      "scripts/**/*.integration.spec.ts",
    ],
    env: { ...FILES_VARIABLES_KEPT_EMPTY },
  },
});
