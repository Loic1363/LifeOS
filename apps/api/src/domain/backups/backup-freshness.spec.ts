import { describe, expect, it } from "vitest";
import {
  type BackupIdentity,
  type BackupKind,
  backupNameOf,
} from "./backup-name.js";
import {
  isBackupStale,
  latestBackup,
  needsCatchUp,
} from "./backup-freshness.js";

const NOW = new Date("2026-11-24T12:00:00Z");

function backupAt(instant: string, kind: BackupKind = "daily"): BackupIdentity {
  const createdAt = new Date(instant);
  return { name: backupNameOf(kind, createdAt), kind, createdAt };
}

describe("the freshness of backups", () => {
  it("finds the latest backup of any kind", () => {
    const latest = backupAt("2026-11-24T08:00:00Z", "pre-migration");
    expect(latestBackup([backupAt("2026-11-23T02:30:00Z"), latest])).toEqual(
      latest,
    );
    expect(latestBackup([])).toBeNull();
  });

  it("warns after 36 hours without a backup, and when there is none", () => {
    expect(isBackupStale(backupAt("2026-11-23T00:00:00Z"), NOW)).toBe(false);
    expect(isBackupStale(backupAt("2026-11-22T23:59:59Z"), NOW)).toBe(true);
    expect(isBackupStale(null, NOW)).toBe(true);
  });

  it("catches up at start when the last daily or manual backup is more than 24 hours old", () => {
    expect(needsCatchUp([backupAt("2026-11-23T12:00:00Z")], NOW)).toBe(false);
    expect(needsCatchUp([backupAt("2026-11-23T11:59:59Z")], NOW)).toBe(true);
    expect(
      needsCatchUp(
        [
          backupAt("2026-11-22T02:30:00Z"),
          backupAt("2026-11-24T10:00:00Z", "pre-migration"),
          backupAt("2026-11-24T11:00:00Z", "pre-update"),
        ],
        NOW,
      ),
    ).toBe(true);
    expect(needsCatchUp([], NOW)).toBe(true);
  });
});
