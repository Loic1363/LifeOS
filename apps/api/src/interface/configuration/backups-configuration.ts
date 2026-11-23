import { resolve } from "node:path";
import { REPOSITORY_ROOT } from "./milestones-configuration.js";

export interface BackupsConfiguration {
  readonly folder: string;
  readonly timeZone: string;
}

export const BACKUPS_CONFIGURATION = Symbol("BackupsConfiguration");

export const BACKUPS_PATH_VARIABLE = "BACKUPS_PATH";
export const DEFAULT_BACKUPS_PATH = "backups";

type Environment = Readonly<Record<string, string | undefined>>;

export function serverTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function loadBackupsConfiguration(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
  timeZone: string = serverTimeZone(),
): BackupsConfiguration {
  const path = environment[BACKUPS_PATH_VARIABLE]?.trim() ?? "";
  return {
    folder: resolve(root, path === "" ? DEFAULT_BACKUPS_PATH : path),
    timeZone,
  };
}
