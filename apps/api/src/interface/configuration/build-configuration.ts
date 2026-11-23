import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BuildInfo } from "../../application/about/about-ports.js";
import { parseCalendarDate } from "../../domain/calendar/calendar-date.js";
import { REPOSITORY_ROOT } from "./milestones-configuration.js";

export const BUILD_CONFIGURATION = Symbol("BuildConfiguration");

export const VERSION_VARIABLE = "LIFEOS_VERSION";
export const RELEASE_DATE_VARIABLE = "LIFEOS_RELEASE_DATE";
export const COMMIT_VARIABLE = "LIFEOS_COMMIT";

const VERSION_PATTERN =
  /^\d+\.\d+\.\d+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;

type Environment = Readonly<Record<string, string | undefined>>;

interface PackageFile {
  readonly version?: unknown;
}

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

export function versionOfPackageFile(repositoryRoot: string): string {
  const parsed = JSON.parse(
    readFileSync(join(repositoryRoot, "package.json"), "utf8"),
  ) as PackageFile;
  if (typeof parsed.version !== "string") {
    throw new Error("The root package.json has no version");
  }
  return parsed.version;
}

function versionFrom(environment: Environment, fallback: () => string): string {
  const version = textOf(environment, VERSION_VARIABLE) || fallback();
  if (!VERSION_PATTERN.test(version)) {
    throw new Error(
      `${VERSION_VARIABLE} must be a semantic version such as 0.1.0, not "${version}"`,
    );
  }
  return version;
}

function releaseDateFrom(environment: Environment): string | null {
  const text = textOf(environment, RELEASE_DATE_VARIABLE);
  if (text === "") {
    return null;
  }
  if (!parseCalendarDate(text).ok) {
    throw new Error(
      `${RELEASE_DATE_VARIABLE} must be a date in YYYY-MM-DD format`,
    );
  }
  return text;
}

function commitFrom(environment: Environment): string | null {
  const text = textOf(environment, COMMIT_VARIABLE).toLowerCase();
  if (text === "") {
    return null;
  }
  if (!COMMIT_PATTERN.test(text)) {
    throw new Error(
      `${COMMIT_VARIABLE} must be a commit hash of 7 to 40 hexadecimal digits`,
    );
  }
  return text;
}

export function loadBuildConfiguration(
  environment: Environment,
  packageVersion: () => string = () => versionOfPackageFile(REPOSITORY_ROOT),
): BuildInfo {
  return {
    version: versionFrom(environment, packageVersion),
    releaseDate: releaseDateFrom(environment),
    commit: commitFrom(environment),
  };
}
