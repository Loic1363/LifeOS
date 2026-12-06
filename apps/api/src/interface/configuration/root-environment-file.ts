import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

export const ROOT_ENVIRONMENT_FILE = fileURLToPath(
  new URL("../../../../../.env", import.meta.url),
);

export type WritableEnvironment = Record<string, string | undefined>;

export function fillMissingVariables(
  environment: WritableEnvironment,
  fileVariables: Readonly<Record<string, string | undefined>>,
): void {
  for (const [name, value] of Object.entries(fileVariables)) {
    if (environment[name] === undefined && value !== undefined) {
      environment[name] = value;
    }
  }
}

export function loadRootEnvironmentFile(
  environment: WritableEnvironment = process.env,
  file: string = ROOT_ENVIRONMENT_FILE,
): void {
  if (existsSync(file)) {
    fillMissingVariables(environment, parseEnv(readFileSync(file, "utf8")));
  }
}
