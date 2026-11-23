import {
  isBackupStale,
  latestBackup,
} from "../../domain/backups/backup-freshness.js";
import type { Clock } from "../clock.js";
import type {
  BackupCatalog,
  BuildInfo,
  MigrationLevel,
  MigrationLevelProbe,
  StoredBackup,
} from "./about-ports.js";

export interface AboutReport {
  readonly build: BuildInfo;
  readonly migration: MigrationLevel;
  readonly timeZone: string;
  readonly lastBackup: StoredBackup | null;
  readonly backupStale: boolean;
}

export class GetAbout {
  constructor(
    private readonly build: BuildInfo,
    private readonly migrations: MigrationLevelProbe,
    private readonly backups: BackupCatalog,
    private readonly clock: Clock,
    private readonly timeZone: string,
  ) {}

  async execute(): Promise<AboutReport> {
    const [migration, backups] = await Promise.all([
      this.migrations.current(),
      this.backups.list(),
    ]);
    const lastBackup = latestBackup(backups);
    return {
      build: this.build,
      migration,
      timeZone: this.timeZone,
      lastBackup,
      backupStale: isBackupStale(lastBackup, this.clock.now()),
    };
  }
}
