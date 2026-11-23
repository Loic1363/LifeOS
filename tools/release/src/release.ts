import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import {
  isReportFile,
  reportOf,
  reportsSince,
  sectionOf,
  withSection,
} from "./changelog.ts";
import { CHANGELOG_FILE, releaseInstructions } from "./git-commands.ts";
import {
  LOCK_FILE,
  PACKAGE_FILES,
  versionOfManifest,
  versionedLock,
  versionedManifest,
} from "./package-versions.ts";
import {
  compareVersions,
  formatVersion,
  parseVersion,
} from "./semantic-version.ts";

export const REPOSITORY_ROOT = fileURLToPath(
  new URL("../../../", import.meta.url),
);

export interface ReleasePlan {
  readonly current: string;
  readonly next: string;
}

export function planRelease(current: string, wanted: string): ReleasePlan {
  const next = parseVersion(wanted.replace(/^v/, ""));
  if (next === null) {
    throw new Error(
      `"${wanted}" is not a semantic version such as 0.1.0, 0.2.0 or 1.0.0-rc.1`,
    );
  }
  const now = parseVersion(current);
  if (now !== null && compareVersions(next, now) <= 0) {
    throw new Error(
      `The next version must be above the current version ${current}`,
    );
  }
  return { current, next: formatVersion(next) };
}

function localDate(instant: Date): string {
  const month = String(instant.getMonth() + 1).padStart(2, "0");
  const day = String(instant.getDate()).padStart(2, "0");
  return `${String(instant.getFullYear())}-${month}-${day}`;
}

function read(root: string, file: string): string {
  return readFileSync(join(root, file), "utf8");
}

export function writeRelease(
  root: string,
  version: string,
  today: Date,
): string {
  for (const file of PACKAGE_FILES) {
    writeFileSync(
      join(root, file),
      versionedManifest(read(root, file), version),
    );
  }
  writeFileSync(
    join(root, LOCK_FILE),
    versionedLock(read(root, LOCK_FILE), version),
  );
  const reportsFolder = join(root, "docs", "reports");
  const reports = readdirSync(reportsFolder)
    .filter(isReportFile)
    .map((file) => reportOf(file, read(reportsFolder, file)));
  const changelog = existsSync(join(root, CHANGELOG_FILE))
    ? read(root, CHANGELOG_FILE)
    : "";
  const section = sectionOf(
    version,
    localDate(today),
    reportsSince(reports, changelog),
  );
  writeFileSync(join(root, CHANGELOG_FILE), withSection(changelog, section));
  return section;
}

async function askForVersion(current: string): Promise<string> {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return await prompt.question(
      `The current version is ${current}. Next version (for example 0.1.0, 0.2.0 or 1.0.0-rc.1): `,
    );
  } finally {
    prompt.close();
  }
}

export async function release(
  args: readonly string[],
  root: string = REPOSITORY_ROOT,
): Promise<void> {
  const current = versionOfManifest(read(root, "package.json"));
  const wanted = args[0] ?? (await askForVersion(current));
  const plan = planRelease(current, wanted);
  const section = writeRelease(root, plan.next, new Date());
  console.log(
    `\nVersion ${plan.current} → ${plan.next}. ${CHANGELOG_FILE} gained:\n\n${section}`,
  );
  console.log(releaseInstructions(plan.next));
}

if (import.meta.main) {
  try {
    await release(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
