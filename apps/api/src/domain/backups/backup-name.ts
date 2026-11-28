export const BACKUP_KINDS = [
  "daily",
  "manual",
  "pre-migration",
  "pre-update",
  "pre-reset",
] as const;

export type BackupKind = (typeof BACKUP_KINDS)[number];

export interface BackupIdentity {
  readonly name: string;
  readonly kind: BackupKind;
  readonly createdAt: Date;
}

export const BACKUP_NAME_PREFIX = "lifeos-";
export const PARTIAL_SUFFIX = ".partial";

const BACKUP_NAME =
  /^lifeos-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})Z-(daily|manual|pre-migration|pre-update|pre-reset)$/;

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export function backupNameOf(kind: BackupKind, createdAt: Date): string {
  const date = [
    String(createdAt.getUTCFullYear()).padStart(4, "0"),
    twoDigits(createdAt.getUTCMonth() + 1),
    twoDigits(createdAt.getUTCDate()),
  ].join("-");
  const time = [
    twoDigits(createdAt.getUTCHours()),
    twoDigits(createdAt.getUTCMinutes()),
    twoDigits(createdAt.getUTCSeconds()),
  ].join("-");
  return `${BACKUP_NAME_PREFIX}${date}T${time}Z-${kind}`;
}

function isBackupKind(text: string): text is BackupKind {
  return BACKUP_KINDS.some((kind) => kind === text);
}

export function readBackupName(name: string): BackupIdentity | null {
  const match = BACKUP_NAME.exec(name);
  if (match === null) {
    return null;
  }
  const [, year, month, day, hour, minute, second, kind] = match;
  if (kind === undefined || !isBackupKind(kind)) {
    return null;
  }
  const createdAt = new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ),
  );
  return backupNameOf(kind, createdAt) === name
    ? { name, kind, createdAt }
    : null;
}

export function newestFirst<T extends BackupIdentity>(
  backups: readonly T[],
): T[] {
  return [...backups].sort(
    (left, right) =>
      right.createdAt.getTime() - left.createdAt.getTime() ||
      right.name.localeCompare(left.name),
  );
}
