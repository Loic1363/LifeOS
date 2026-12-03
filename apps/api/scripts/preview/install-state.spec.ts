import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  INSTALL_STAMP,
  LOCKFILE,
  NPM_INSTALLED_LOCKFILE,
  installStateOf,
  lockfileFingerprint,
  readInstallFacts,
  recordInstall,
} from "./install-state.ts";

const LOCKFILE_TEXT = '{"lockfileVersion":3}\n';
const folders: string[] = [];

function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "lifeos-install-state-"));
  folders.push(root);
  writeFileSync(join(root, LOCKFILE), LOCKFILE_TEXT);
  return root;
}

function installedByNpm(root: string, secondsAfterLockfile: number): void {
  mkdirSync(join(root, "node_modules"), { recursive: true });
  const installed = join(root, NPM_INSTALLED_LOCKFILE);
  writeFileSync(installed, "{}");
  const lockfileTime = new Date("2026-12-01T10:00:00Z");
  utimesSync(join(root, LOCKFILE), lockfileTime, lockfileTime);
  const installTime = new Date(
    lockfileTime.getTime() + secondsAfterLockfile * 1000,
  );
  utimesSync(installed, installTime, installTime);
}

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

describe("the install state", () => {
  it("is missing without an npm install", () => {
    expect(installStateOf(readInstallFacts(repository()))).toBe("missing");
  });

  it("is current right after a recorded install", () => {
    const root = repository();
    installedByNpm(root, 60);
    recordInstall(root);
    expect(installStateOf(readInstallFacts(root))).toBe("current");
  });

  it("is changed once the lockfile differs from the recorded one", () => {
    const root = repository();
    installedByNpm(root, 60);
    recordInstall(root);
    writeFileSync(join(root, LOCKFILE), '{"lockfileVersion":3,"x":1}\n');
    expect(installStateOf(readInstallFacts(root))).toBe("changed");
  });

  it("trusts an npm install newer than the lockfile when nothing was recorded", () => {
    const root = repository();
    installedByNpm(root, 60);
    expect(installStateOf(readInstallFacts(root))).toBe("current");
  });

  it("is changed when the lockfile is newer than the npm install and nothing was recorded", () => {
    const root = repository();
    installedByNpm(root, -60);
    expect(installStateOf(readInstallFacts(root))).toBe("changed");
  });

  it("records the fingerprint inside node_modules, the same for both line endings", () => {
    const root = repository();
    installedByNpm(root, 60);
    recordInstall(root);
    const facts = readInstallFacts(root);
    expect(facts.stampText?.trim()).toBe(lockfileFingerprint(LOCKFILE_TEXT));
    expect(INSTALL_STAMP.startsWith("node_modules")).toBe(true);
    expect(lockfileFingerprint("a\r\nb\r\n")).toBe(
      lockfileFingerprint("a\nb\n"),
    );
  });
});
