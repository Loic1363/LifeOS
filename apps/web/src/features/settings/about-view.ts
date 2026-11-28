import type { AboutResponse } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatBytes, formatDayMonthYear, formatFileDate } from "../../style";

export interface AboutRow {
  readonly label: string;
  readonly value: string;
  readonly title?: string;
}

export const DEVELOPMENT_BUILD = "Development build";
export const NO_MIGRATION = "No migration applied";
export const NO_BACKUP = "No backup yet";
export const NO_BACKUP_WARNING =
  "No backup has been taken yet. Take one on the server as the runbook explains.";
export const STALE_BACKUP_WARNING =
  "The last backup is more than 36 hours old. Check the backup service on the server.";

const SHORT_COMMIT_LENGTH = 7;

const BACKUP_KIND_WORDS: Readonly<
  Record<NonNullable<AboutResponse["lastBackup"]>["kind"], string>
> = {
  daily: "daily",
  manual: "taken by hand",
  "pre-migration": "before a migration",
  "pre-update": "before an update",
  "pre-reset": "before a fresh start",
};

function migrationText(migration: AboutResponse["migration"]): string {
  if (migration.latest === null) {
    return NO_MIGRATION;
  }
  const applied =
    migration.applied === 1
      ? "1 migration applied"
      : `${String(migration.applied)} migrations applied`;
  return `${migration.latest} · ${applied}`;
}

function backupText(backup: AboutResponse["lastBackup"]): string {
  if (backup === null) {
    return NO_BACKUP;
  }
  return `${formatFileDate(new Date(backup.createdAt))} · ${formatBytes(backup.sizeBytes)} · ${BACKUP_KIND_WORDS[backup.kind]}`;
}

export function aboutRows(about: AboutResponse): readonly AboutRow[] {
  return [
    { label: "Version", value: about.version },
    {
      label: "Released",
      value:
        about.releaseDate === null
          ? DEVELOPMENT_BUILD
          : formatDayMonthYear(toLocalDate(about.releaseDate)),
    },
    about.commit === null
      ? { label: "Build commit", value: DEVELOPMENT_BUILD }
      : {
          label: "Build commit",
          value: about.commit.slice(0, SHORT_COMMIT_LENGTH),
          title: about.commit,
        },
    { label: "Database", value: migrationText(about.migration) },
    { label: "Server time zone", value: about.timeZone },
    { label: "Last backup", value: backupText(about.lastBackup) },
  ];
}

export function backupWarning(about: AboutResponse): string | null {
  if (!about.backupStale) {
    return null;
  }
  return about.lastBackup === null ? NO_BACKUP_WARNING : STALE_BACKUP_WARNING;
}
