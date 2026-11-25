import { describe, expect, it } from "vitest";
import {
  type BackupIdentity,
  type BackupKind,
  backupNameOf,
} from "./backup-name.js";
import { backupsToKeep, backupsToRemove } from "./backup-retention.js";

const ZONE = "Europe/Brussels";
const DAY = 86_400_000;

function backupAt(instant: string, kind: BackupKind = "daily"): BackupIdentity {
  const createdAt = new Date(instant);
  return { name: backupNameOf(kind, createdAt), kind, createdAt };
}

function dailyBackups(from: string, days: number): BackupIdentity[] {
  const start = new Date(from).getTime();
  return Array.from({ length: days }, (_, index) =>
    backupAt(new Date(start + index * DAY).toISOString()),
  );
}

describe("the retention of backups", () => {
  it("keeps everything while there are few backups", () => {
    const backups = dailyBackups("2026-11-20T02:30:00Z", 5);
    expect(backupsToRemove(backups, ZONE)).toEqual([]);
  });

  it("keeps 7 daily, 4 weekly and 12 monthly backups out of a year and a half of days", () => {
    const backups = dailyBackups("2025-06-01T02:30:00Z", 541);
    const kept = [...backupsToKeep(backups, ZONE)].sort();

    expect(backups.at(-1)?.createdAt.toISOString()).toBe(
      "2026-11-23T02:30:00.000Z",
    );
    expect(kept).toEqual(
      [
        "2025-12-31",
        "2026-01-31",
        "2026-02-28",
        "2026-03-31",
        "2026-04-30",
        "2026-05-31",
        "2026-06-30",
        "2026-07-31",
        "2026-08-31",
        "2026-09-30",
        "2026-10-31",
        "2026-11-08",
        "2026-11-15",
        "2026-11-17",
        "2026-11-18",
        "2026-11-19",
        "2026-11-20",
        "2026-11-21",
        "2026-11-22",
        "2026-11-23",
      ].map((day) => `lifeos-${day}T02-30-00Z-daily`),
    );
    expect(backupsToRemove(backups, ZONE)).toHaveLength(541 - kept.length);
  });

  it("keeps a manual backup apart, so it never replaces the daily backup of its day", () => {
    const backups = [
      backupAt("2026-11-23T02:30:00Z"),
      backupAt("2026-11-23T18:00:00Z", "manual"),
      backupAt("2026-11-22T02:30:00Z"),
    ];

    expect(backupsToRemove(backups, ZONE)).toEqual([]);
  });

  it("keeps the 10 newest manual backups, whatever the days of the daily ones", () => {
    const manual = Array.from({ length: 12 }, (_, index) =>
      backupAt(
        new Date(Date.UTC(2026, 10, 1 + index, 18)).toISOString(),
        "manual",
      ),
    );
    const daily = dailyBackups("2026-11-10T02:30:00Z", 3);

    expect(backupsToRemove([...manual, ...daily], ZONE)).toEqual([
      manual[1]?.name,
      manual[0]?.name,
    ]);
  });

  it("counts days in the time zone of the server", () => {
    const backups = [
      backupAt("2026-11-23T23:30:00Z"),
      backupAt("2026-11-23T22:30:00Z"),
    ];

    expect(backupsToRemove(backups, ZONE)).toEqual([]);
    expect(backupsToRemove(backups, "UTC")).toEqual([
      "lifeos-2026-11-23T22-30-00Z-daily",
    ]);
  });

  it("keeps the 10 newest backups taken before a migration, apart from the rule of days", () => {
    const before = Array.from({ length: 12 }, (_, index) =>
      backupAt(
        new Date(Date.UTC(2026, 0, 1 + index * 30, 12)).toISOString(),
        "pre-migration",
      ),
    );
    const daily = dailyBackups("2026-11-10T02:30:00Z", 14);

    const removed = backupsToRemove([...before, ...daily], ZONE);

    expect(removed.filter((name) => name.endsWith("pre-migration"))).toEqual([
      before[1]?.name,
      before[0]?.name,
    ]);
    expect(removed.filter((name) => name.endsWith("daily"))).toEqual(
      daily
        .slice(0, 7)
        .filter((backup) => backup.createdAt.getUTCDate() !== 15)
        .reverse()
        .map((backup) => backup.name),
    );
  });

  it("keeps the 10 newest backups taken before an update, apart from the other kinds", () => {
    const beforeUpdates = Array.from({ length: 11 }, (_, index) =>
      backupAt(
        new Date(Date.UTC(2026, 0, 1 + index * 30, 12)).toISOString(),
        "pre-update",
      ),
    );
    const beforeMigrations = Array.from({ length: 3 }, (_, index) =>
      backupAt(
        new Date(Date.UTC(2026, 0, 2 + index, 12)).toISOString(),
        "pre-migration",
      ),
    );

    const removed = backupsToRemove(
      [...beforeUpdates, ...beforeMigrations],
      ZONE,
    );

    expect(removed).toEqual([beforeUpdates[0]?.name]);
  });
});
