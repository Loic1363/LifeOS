import { isAbsolute, resolve } from "node:path";
import {
  DEFAULT_BACKUP_TIME,
  readBackupTime,
} from "../../domain/backups/daily-run.js";
import {
  GITHUB_API_URL,
  REPOSITORY_PATTERN,
} from "../../infrastructure/updates/github-releases-source.js";
import { REPOSITORY_ROOT } from "./milestones-configuration.js";

export const UPDATES_CONFIGURATION = Symbol("UpdatesConfiguration");

export const UPDATER_URL_VARIABLE = "UPDATER_URL";
export const UPDATER_SECRET_FILE_VARIABLE = "UPDATER_SECRET_FILE";
export const UPDATES_PATH_VARIABLE = "UPDATES_PATH";
export const RELEASES_REPOSITORY_VARIABLE = "LIFEOS_RELEASES_REPOSITORY";
export const RELEASES_API_URL_VARIABLE = "LIFEOS_RELEASES_API_URL";
export const BACKUP_TIME_VARIABLE = "BACKUP_TIME";
export const DEFAULT_UPDATES_PATH = ".cache/updates";

export interface UpdatesConfiguration {
  readonly updaterUrl: string | null;
  readonly secretFile: string | null;
  readonly folder: string;
  readonly repository: string | null;
  readonly releasesApiUrl: string;
  readonly backupMinute: number;
}

type Environment = Readonly<Record<string, string | undefined>>;

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function httpUrlOf(text: string, name: string): string {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new Error(`${name} must be an http or https address, not "${text}"`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${name} must be an http or https address, not "${text}"`);
  }
  return text.replace(/\/+$/, "");
}

export function loadUpdatesConfiguration(
  environment: Environment,
  root: string = REPOSITORY_ROOT,
): UpdatesConfiguration {
  const updaterText = textOf(environment, UPDATER_URL_VARIABLE);
  const secretText = textOf(environment, UPDATER_SECRET_FILE_VARIABLE);
  const repository = textOf(environment, RELEASES_REPOSITORY_VARIABLE);
  if (repository !== "" && !REPOSITORY_PATTERN.test(repository)) {
    throw new Error(
      `${RELEASES_REPOSITORY_VARIABLE} must name a repository as owner/name, not "${repository}"`,
    );
  }
  const apiText = textOf(environment, RELEASES_API_URL_VARIABLE);
  const backupTime =
    textOf(environment, BACKUP_TIME_VARIABLE) || DEFAULT_BACKUP_TIME;
  const backupMinute = readBackupTime(backupTime);
  if (backupMinute === null) {
    throw new Error(
      `${BACKUP_TIME_VARIABLE} must be a 24-hour time such as ${DEFAULT_BACKUP_TIME}, not "${backupTime}"`,
    );
  }
  const folder =
    textOf(environment, UPDATES_PATH_VARIABLE) || DEFAULT_UPDATES_PATH;
  return {
    updaterUrl:
      updaterText === "" ? null : httpUrlOf(updaterText, UPDATER_URL_VARIABLE),
    secretFile:
      secretText === ""
        ? null
        : isAbsolute(secretText)
          ? secretText
          : resolve(root, secretText),
    folder: resolve(root, folder),
    repository: repository === "" ? null : repository,
    releasesApiUrl:
      apiText === ""
        ? GITHUB_API_URL
        : httpUrlOf(apiText, RELEASES_API_URL_VARIABLE),
    backupMinute,
  };
}
