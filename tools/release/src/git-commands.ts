import { LOCK_FILE, PACKAGE_FILES } from "./package-versions.ts";

export const CHANGELOG_FILE = "CHANGELOG.md";

export function releaseBranchOf(version: string): string {
  return `release/v${version}`;
}

export function tagOf(version: string): string {
  return `v${version}`;
}

export function commandsOnTheReleaseBranch(version: string): string[] {
  return [
    `git switch -c ${releaseBranchOf(version)}`,
    `git add ${[CHANGELOG_FILE, LOCK_FILE, ...PACKAGE_FILES].join(" ")}`,
    `git commit -m "Release ${tagOf(version)}"`,
    `git push -u origin ${releaseBranchOf(version)}`,
  ];
}

export function commandsAfterTheMerge(version: string): string[] {
  return [
    "git switch main",
    "git pull --ff-only",
    `git tag -a ${tagOf(version)} -m "LifeOS ${version}"`,
    `git push origin ${tagOf(version)}`,
  ];
}

export function releaseInstructions(version: string): string {
  return [
    `Version ${version} is written. Run these commands yourself; this script runs none:`,
    "",
    "1. On a release branch, commit and push:",
    ...commandsOnTheReleaseBranch(version).map((command) => `   ${command}`),
    "",
    `2. Open a pull request from ${releaseBranchOf(version)} to main, wait for the CI checks, and merge it.`,
    "",
    "3. On main, tag the merged commit and push the tag, which starts the release workflow:",
    ...commandsAfterTheMerge(version).map((command) => `   ${command}`),
    "",
  ].join("\n");
}
