import { readBackupName, type BackupIdentity } from "../backups/backup-name.js";
import { nextDailyRun } from "../backups/daily-run.js";
import {
  addDays,
  calendarDatesEqual,
  formatCalendarDate,
  parseCalendarDate,
  toDayNumber,
} from "../calendar/calendar-date.js";
import {
  instantOfLocalTime,
  localCalendarDate,
} from "../calendar/local-day.js";
import { type PublishedRelease, newestFullReleaseAbove } from "./releases.js";

export const MINUTES_PER_DAY = 24 * 60;
export const AUTOMATIC_DELAY_AFTER_BACKUP_MINUTES = 30;
export const TOKEN_EXPIRY_WARNING_DAYS = 30;

export interface OfferContext {
  readonly releases: readonly PublishedRelease[];
  readonly installed: string;
  readonly skippedVersion: string | null;
  readonly remindAfter: Date | null;
  readonly now: Date;
  readonly operationRunning: boolean;
}

export function offeredVersion(context: OfferContext): string | null {
  if (
    context.operationRunning ||
    (context.remindAfter !== null &&
      context.remindAfter.getTime() > context.now.getTime())
  ) {
    return null;
  }
  return (
    newestFullReleaseAbove(
      context.releases,
      context.installed,
      new Set(context.skippedVersion === null ? [] : [context.skippedVersion]),
    )?.version ?? null
  );
}

export function nextLocalDayStart(now: Date, timeZone: string): Date {
  return instantOfLocalTime(
    addDays(localCalendarDate(now, timeZone), 1),
    0,
    timeZone,
  );
}

export function nextAutomaticRun(
  now: Date,
  backupMinute: number,
  timeZone: string,
): Date {
  return nextDailyRun(
    now,
    (backupMinute + AUTOMATIC_DELAY_AFTER_BACKUP_MINUTES) % MINUTES_PER_DAY,
    timeZone,
  );
}

export interface FinishedOperationFacts {
  readonly toVersion: string;
  readonly state: string;
}

export function versionsThatFailed(
  operations: readonly FinishedOperationFacts[],
): Set<string> {
  return new Set(
    operations
      .filter((operation) =>
        ["rolled-back", "failed", "not-applied"].includes(operation.state),
      )
      .map((operation) => operation.toVersion),
  );
}

export interface AutomaticContext {
  readonly releases: readonly PublishedRelease[];
  readonly installed: string;
  readonly skippedVersion: string | null;
  readonly operations: readonly FinishedOperationFacts[];
}

export function automaticCandidate(context: AutomaticContext): string | null {
  const excluded = versionsThatFailed(context.operations);
  if (context.skippedVersion !== null) {
    excluded.add(context.skippedVersion);
  }
  return (
    newestFullReleaseAbove(context.releases, context.installed, excluded)
      ?.version ?? null
  );
}

export function dailyBackupTakenToday(
  backups: readonly BackupIdentity[],
  now: Date,
  timeZone: string,
): boolean {
  const today = localCalendarDate(now, timeZone);
  return backups.some(
    (backup) =>
      readBackupName(backup.name)?.kind === "daily" &&
      calendarDatesEqual(localCalendarDate(backup.createdAt, timeZone), today),
  );
}

export function daysUntil(
  expiresOn: string,
  now: Date,
  timeZone: string,
): number | null {
  const parsed = parseCalendarDate(expiresOn);
  if (!parsed.ok) {
    return null;
  }
  return (
    toDayNumber(parsed.value) - toDayNumber(localCalendarDate(now, timeZone))
  );
}

export function calendarDateText(instant: Date, timeZone: string): string {
  return formatCalendarDate(localCalendarDate(instant, timeZone));
}
