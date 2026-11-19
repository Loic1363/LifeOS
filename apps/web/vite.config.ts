import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const REPOSITORY_ROOT = "../..";
const API_VARIABLE_PREFIX = "API_";
const DEFAULT_API_PORT = "3000";

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, REPOSITORY_ROOT, API_VARIABLE_PREFIX);
  const apiPort = environment["API_PORT"] ?? DEFAULT_API_PORT;
  const apiProxy = {
    "/api": { target: `http://localhost:${apiPort}`, xfwd: true },
  };

  return {
    plugins: [react()],
    server: { proxy: apiProxy },
    preview: { proxy: apiProxy },
    test: {
      environment: "jsdom",
      setupFiles: ["./test/setup.ts"],
      css: true,
    },
  };
});
