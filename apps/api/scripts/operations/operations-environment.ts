import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_BACKUP_TIME,
  readBackupTime,
} from "../../src/domain/backups/daily-run.ts";

export const REPOSITORY_ROOT = fileURLToPath(
  new URL("../../../../", import.meta.url),
);

export type PostgresClientKind = "local" | "development";

export interface OperationsEnvironment {
  readonly databaseUrl: string;
  readonly backupsFolder: string;
  readonly exportsFolder: string;
  readonly overridesFolder: string | null;
  readonly timeZone: string;
  readonly backupMinute: number;
  readonly client: PostgresClientKind;
  readonly version: string;
}

type Environment = Readonly<Record<string, string | undefined>>;

interface PackageFile {
  readonly version?: unknown;
}

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function packageVersion(root: string): string {
  const parsed = JSON.parse(
    readFileSync(join(root, "package.json"), "utf8"),
  ) as PackageFile;
  return typeof parsed.version === "string" ? parsed.version : "unknown";
}

function folderFrom(
  environment: Environment,
  name: string,
  fallback: string,
  root: string,
): string {
  const value = textOf(environment, name);
  return resolve(root, value === "" ? fallback : value);
}

export function readOperationsEnvironment(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): OperationsEnvironment {
  const databaseUrl = textOf(environment, "DATABASE_URL");
  if (databaseUrl === "") {
    throw new Error("DATABASE_URL must be set");
  }
  const backupTime = textOf(environment, "BACKUP_TIME") || DEFAULT_BACKUP_TIME;
  const backupMinute = readBackupTime(backupTime);
  if (backupMinute === null) {
    throw new Error(
      `BACKUP_TIME must be a 24-hour time such as ${DEFAULT_BACKUP_TIME}, not "${backupTime}"`,
    );
  }
  const overrides = textOf(environment, "OVERRIDES_PATH");
  return {
    databaseUrl,
    backupsFolder: folderFrom(environment, "BACKUPS_PATH", "backups", root),
    exportsFolder: folderFrom(environment, "EXPORTS_PATH", "exports", root),
    overridesFolder: overrides === "" ? null : resolve(root, overrides),
    timeZone,
    backupMinute,
    client:
      textOf(environment, "LIFEOS_POSTGRES_CLIENT") === "local"
        ? "local"
        : "development",
    version: textOf(environment, "LIFEOS_VERSION") || packageVersion(root),
  };
}
