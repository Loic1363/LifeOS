import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT_ENVIRONMENT_FILE = fileURLToPath(
  new URL("../../../../../.env", import.meta.url),
);

export function loadRootEnvironmentFile(): void {
  if (existsSync(ROOT_ENVIRONMENT_FILE)) {
    process.loadEnvFile(ROOT_ENVIRONMENT_FILE);
  }
}
