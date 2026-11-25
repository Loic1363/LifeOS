import { type BackupIdentity, newestFirst } from "./backup-name.js";

export const STALE_AFTER_HOURS = 36;
export const CATCH_UP_AFTER_HOURS = 24;

const MILLISECONDS_PER_HOUR = 3_600_000;

export function latestBackup<T extends BackupIdentity>(
  backups: readonly T[],
): T | null {
  return newestFirst(backups)[0] ?? null;
}

export function isOlderThan(
  backup: BackupIdentity | null,
  now: Date,
  hours: number,
): boolean {
  return (
    backup === null ||
    now.getTime() - backup.createdAt.getTime() > hours * MILLISECONDS_PER_HOUR
  );
}

export function isBackupStale(
  backup: BackupIdentity | null,
  now: Date,
): boolean {
  return isOlderThan(backup, now, STALE_AFTER_HOURS);
}

export function needsCatchUp(
  backups: readonly BackupIdentity[],
  now: Date,
): boolean {
  const scheduled = backups.filter(
    (backup) => backup.kind === "daily" || backup.kind === "manual",
  );
  return isOlderThan(latestBackup(scheduled), now, CATCH_UP_AFTER_HOURS);
}
