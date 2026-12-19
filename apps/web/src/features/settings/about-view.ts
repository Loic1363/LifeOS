import type { AboutResponse } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";

export interface AboutRow {
  readonly label: string;
  readonly value: string;
  readonly title?: string;
}

const SHORT_COMMIT_LENGTH = 7;

function migrationText(
  migration: AboutResponse["migration"],
  { messages }: Wording,
): string {
  const words = messages.settings.about;
  return migration.latest === null
    ? words.noMigration
    : `${migration.latest} · ${words.migrationsApplied(migration.applied)}`;
}

function backupText(
  backup: AboutResponse["lastBackup"],
  { messages, formats }: Wording,
): string {
  const words = messages.settings.about;
  return backup === null
    ? words.noBackup
    : [
        formats.formatFileDate(new Date(backup.createdAt)),
        formats.formatBytes(backup.sizeBytes),
        words.backupKinds[backup.kind],
      ].join(" · ");
}

export function aboutRows(
  about: AboutResponse,
  wording: Wording,
): readonly AboutRow[] {
  const words = wording.messages.settings.about;
  return [
    { label: words.version, value: about.version },
    {
      label: words.released,
      value:
        about.releaseDate === null
          ? words.developmentBuild
          : wording.formats.formatDayMonthYear(toLocalDate(about.releaseDate)),
    },
    about.commit === null
      ? { label: words.buildCommit, value: words.developmentBuild }
      : {
          label: words.buildCommit,
          value: about.commit.slice(0, SHORT_COMMIT_LENGTH),
          title: about.commit,
        },
    { label: words.database, value: migrationText(about.migration, wording) },
    { label: words.timeZone, value: about.timeZone },
    { label: words.lastBackup, value: backupText(about.lastBackup, wording) },
  ];
}

export function backupWarning(
  about: AboutResponse,
  { messages }: Wording,
): string | null {
  if (!about.backupStale) {
    return null;
  }
  const { noBackupWarning, staleBackupWarning } = messages.settings.about;
  return about.lastBackup === null ? noBackupWarning : staleBackupWarning;
}
