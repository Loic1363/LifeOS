import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const LOCKFILE = "package-lock.json";
export const MODULES_FOLDER = "node_modules";
export const NPM_INSTALLED_LOCKFILE = join(
  MODULES_FOLDER,
  ".package-lock.json",
);
export const INSTALL_STAMP = join(MODULES_FOLDER, ".lifeos-preview-lockfile");

export type InstallState = "missing" | "changed" | "current";

export interface InstallFacts {
  readonly lockfileText: string;
  readonly installedByNpm: boolean;
  readonly npmInstallIsNewer: boolean;
  readonly stampText: string | null;
}

export function lockfileFingerprint(lockfileText: string): string {
  return createHash("sha256")
    .update(lockfileText.replaceAll("\r\n", "\n"))
    .digest("hex");
}

export function installStateOf(facts: InstallFacts): InstallState {
  if (!facts.installedByNpm) {
    return "missing";
  }
  if (facts.stampText !== null) {
    return facts.stampText.trim() === lockfileFingerprint(facts.lockfileText)
      ? "current"
      : "changed";
  }
  return facts.npmInstallIsNewer ? "current" : "changed";
}

function modifiedAt(path: string): number {
  return statSync(path).mtimeMs;
}

export function readInstallFacts(root: string): InstallFacts {
  const lockfile = join(root, LOCKFILE);
  const installed = join(root, NPM_INSTALLED_LOCKFILE);
  const stamp = join(root, INSTALL_STAMP);
  const installedByNpm = existsSync(installed);
  return {
    lockfileText: readFileSync(lockfile, "utf8"),
    installedByNpm,
    npmInstallIsNewer:
      installedByNpm && modifiedAt(installed) >= modifiedAt(lockfile),
    stampText: existsSync(stamp) ? readFileSync(stamp, "utf8") : null,
  };
}

export function recordInstall(root: string): void {
  const lockfileText = readFileSync(join(root, LOCKFILE), "utf8");
  writeFileSync(
    join(root, INSTALL_STAMP),
    `${lockfileFingerprint(lockfileText)}\n`,
  );
}
