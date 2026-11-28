import { formatCalendarDate } from "../calendar/calendar-date.js";
import { formatIsoWeek, isoWeekOf } from "../calendar/iso-week.js";
import { localCalendarDate } from "../calendar/local-day.js";
import {
  type BackupIdentity,
  type BackupKind,
  newestFirst,
} from "./backup-name.js";

export interface RetentionRule {
  readonly daily: number;
  readonly weekly: number;
  readonly monthly: number;
  readonly manual: number;
  readonly preMigration: number;
  readonly preUpdate: number;
  readonly preReset: number;
}

export const RETENTION: RetentionRule = {
  daily: 7,
  weekly: 4,
  monthly: 12,
  manual: 10,
  preMigration: 10,
  preUpdate: 10,
  preReset: 5,
};

type PeriodKey = (backup: BackupIdentity) => string;

function keepNewestPerPeriod(
  backups: readonly BackupIdentity[],
  periodOf: PeriodKey,
  periods: number,
  kept: Set<string>,
): void {
  const seen = new Set<string>();
  for (const backup of backups) {
    if (seen.size >= periods) {
      return;
    }
    const period = periodOf(backup);
    if (!seen.has(period)) {
      seen.add(period);
      kept.add(backup.name);
    }
  }
}

function keepNewestOfKind(
  ordered: readonly BackupIdentity[],
  kind: BackupKind,
  count: number,
  kept: Set<string>,
): void {
  for (const backup of ordered
    .filter((candidate) => candidate.kind === kind)
    .slice(0, count)) {
    kept.add(backup.name);
  }
}

export function backupsToKeep(
  backups: readonly BackupIdentity[],
  timeZone: string,
  rule: RetentionRule = RETENTION,
): Set<string> {
  const ordered = newestFirst(backups);
  const scheduled = ordered.filter((backup) => backup.kind === "daily");
  const dayOf = (backup: BackupIdentity) =>
    localCalendarDate(backup.createdAt, timeZone);
  const kept = new Set<string>();
  keepNewestPerPeriod(
    scheduled,
    (backup) => formatCalendarDate(dayOf(backup)),
    rule.daily,
    kept,
  );
  keepNewestPerPeriod(
    scheduled,
    (backup) => formatIsoWeek(isoWeekOf(dayOf(backup))),
    rule.weekly,
    kept,
  );
  keepNewestPerPeriod(
    scheduled,
    (backup) => formatCalendarDate(dayOf(backup)).slice(0, 7),
    rule.monthly,
    kept,
  );
  keepNewestOfKind(ordered, "manual", rule.manual, kept);
  keepNewestOfKind(ordered, "pre-migration", rule.preMigration, kept);
  keepNewestOfKind(ordered, "pre-update", rule.preUpdate, kept);
  keepNewestOfKind(ordered, "pre-reset", rule.preReset, kept);
  return kept;
}

export function backupsToRemove(
  backups: readonly BackupIdentity[],
  timeZone: string,
  rule: RetentionRule = RETENTION,
): string[] {
  const kept = backupsToKeep(backups, timeZone, rule);
  return newestFirst(backups)
    .filter((backup) => !kept.has(backup.name))
    .map((backup) => backup.name);
}
