import type { BackupIdentity } from "../../domain/backups/backup-name.js";

export interface BuildInfo {
  readonly version: string;
  readonly releaseDate: string | null;
  readonly commit: string | null;
}

export interface MigrationLevel {
  readonly latest: string | null;
  readonly applied: number;
}

export interface MigrationLevelProbe {
  current(): Promise<MigrationLevel>;
}

export interface StoredBackup extends BackupIdentity {
  readonly sizeBytes: number;
}

export interface BackupCatalog {
  list(): Promise<StoredBackup[]>;
}

export const MIGRATION_LEVEL_PROBE = Symbol("MigrationLevelProbe");
export const BACKUP_CATALOG = Symbol("BackupCatalog");
