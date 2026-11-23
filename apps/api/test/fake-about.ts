import type {
  BackupCatalog,
  BuildInfo,
  MigrationLevel,
  MigrationLevelProbe,
  StoredBackup,
} from "../src/application/about/about-ports.js";
import type { BackupsConfiguration } from "../src/interface/configuration/backups-configuration.js";

export const TEST_BUILD: BuildInfo = {
  version: "0.1.0",
  releaseDate: "2026-11-24",
  commit: "0123456789abcdef0123456789abcdef01234567",
};

export const TEST_BACKUPS_CONFIGURATION: BackupsConfiguration = {
  folder: "unused-backups",
  timeZone: "Europe/Brussels",
};

export class FakeMigrationLevelProbe implements MigrationLevelProbe {
  constructor(public level: MigrationLevel = { latest: null, applied: 0 }) {}

  current(): Promise<MigrationLevel> {
    return Promise.resolve(this.level);
  }
}

export class FakeBackupCatalog implements BackupCatalog {
  constructor(public backups: StoredBackup[] = []) {}

  list(): Promise<StoredBackup[]> {
    return Promise.resolve(this.backups);
  }
}
