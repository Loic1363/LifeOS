import { Module } from "@nestjs/common";
import {
  BACKUP_CATALOG,
  type BackupCatalog,
  type BuildInfo,
} from "../../application/about/about-ports.js";
import { CLOCK, type Clock } from "../../application/clock.js";
import { FilesLock } from "../../application/files/files-lock.js";
import {
  DATABASE_PROBE,
  type DatabaseProbe,
} from "../../application/health/database-probe.js";
import { GetSystemStatus } from "../../application/updates/get-system-status.js";
import { ManageUpdates } from "../../application/updates/manage-updates.js";
import { ReleasesWatch } from "../../application/updates/releases-watch.js";
import {
  DISK_PROBE,
  type DiskProbe,
  PASSWORD_CHECK,
  type PasswordCheck,
  RELEASES_SOURCE,
  RELEASES_TOKEN_STORE,
  type ReleasesSource,
  type ReleasesTokenStore,
  UPDATER_CLIENT,
  UPDATE_PREFERENCES_STORE,
  type UpdatePreferencesStore,
  type UpdaterClient,
} from "../../application/updates/updates-ports.js";
import { FolderBackupCatalog } from "../../infrastructure/backups/folder-backup-catalog.js";
import type { PrismaClient } from "../../infrastructure/database/generated/prisma/client.js";
import { PrismaDatabaseProbe } from "../../infrastructure/database/prisma-database-probe.js";
import {
  FileReleasesTokenStore,
  FileUpdatePreferencesStore,
  StatfsDiskProbe,
} from "../../infrastructure/updates/file-update-stores.js";
import { GithubReleasesSource } from "../../infrastructure/updates/github-releases-source.js";
import { HttpUpdaterClient } from "../../infrastructure/updates/http-updater-client.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  BACKUPS_CONFIGURATION,
  type BackupsConfiguration,
} from "../configuration/backups-configuration.js";
import { BUILD_CONFIGURATION } from "../configuration/build-configuration.js";
import {
  FILES_CONFIGURATION,
  type FilesConfiguration,
} from "../configuration/files-configuration.js";
import {
  UPDATES_CONFIGURATION,
  type UpdatesConfiguration,
} from "../configuration/updates-configuration.js";
import { DatabaseModule, PRISMA_CLIENT } from "../database/database.module.js";
import { FilesModule } from "../files/files.module.js";
import { SystemStatusController } from "./system-status.controller.js";
import { UpdatesController } from "./updates.controller.js";
import { UpdatesSchedulers } from "./updates-schedulers.js";

@Module({
  imports: [DatabaseModule, ClockModule, FilesModule],
  controllers: [UpdatesController, SystemStatusController],
  providers: [
    {
      provide: UPDATER_CLIENT,
      useFactory: (configuration: UpdatesConfiguration) =>
        new HttpUpdaterClient(
          configuration.updaterUrl,
          configuration.secretFile,
        ),
      inject: [UPDATES_CONFIGURATION],
    },
    {
      provide: RELEASES_SOURCE,
      useFactory: (configuration: UpdatesConfiguration) =>
        new GithubReleasesSource(
          configuration.repository,
          configuration.releasesApiUrl,
        ),
      inject: [UPDATES_CONFIGURATION],
    },
    {
      provide: RELEASES_TOKEN_STORE,
      useFactory: (configuration: UpdatesConfiguration) =>
        new FileReleasesTokenStore(configuration.folder),
      inject: [UPDATES_CONFIGURATION],
    },
    {
      provide: UPDATE_PREFERENCES_STORE,
      useFactory: (configuration: UpdatesConfiguration) =>
        new FileUpdatePreferencesStore(configuration.folder),
      inject: [UPDATES_CONFIGURATION],
    },
    { provide: DISK_PROBE, useFactory: () => new StatfsDiskProbe() },
    {
      provide: PASSWORD_CHECK,
      useFactory: (lock: FilesLock): PasswordCheck => ({
        confirm: (device, password) => lock.confirmPassword(device, password),
      }),
      inject: [FilesLock],
    },
    {
      provide: DATABASE_PROBE,
      useFactory: (prisma: PrismaClient) => new PrismaDatabaseProbe(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: BACKUP_CATALOG,
      useFactory: (configuration: BackupsConfiguration) =>
        new FolderBackupCatalog(configuration.folder),
      inject: [BACKUPS_CONFIGURATION],
    },
    {
      provide: ReleasesWatch,
      useFactory: (
        source: ReleasesSource,
        tokens: ReleasesTokenStore,
        clock: Clock,
      ) => new ReleasesWatch(source, tokens, clock),
      inject: [RELEASES_SOURCE, RELEASES_TOKEN_STORE, CLOCK],
    },
    {
      provide: ManageUpdates,
      useFactory: (
        updater: UpdaterClient,
        watch: ReleasesWatch,
        source: ReleasesSource,
        tokens: ReleasesTokenStore,
        preferences: UpdatePreferencesStore,
        passwords: PasswordCheck,
        clock: Clock,
        build: BuildInfo,
        backups: BackupsConfiguration,
      ) =>
        new ManageUpdates(
          updater,
          watch,
          source,
          tokens,
          preferences,
          passwords,
          clock,
          {
            installedVersion: build.version,
            timeZone: backups.timeZone,
          },
        ),
      inject: [
        UPDATER_CLIENT,
        ReleasesWatch,
        RELEASES_SOURCE,
        RELEASES_TOKEN_STORE,
        UPDATE_PREFERENCES_STORE,
        PASSWORD_CHECK,
        CLOCK,
        BUILD_CONFIGURATION,
        BACKUPS_CONFIGURATION,
      ],
    },
    {
      provide: GetSystemStatus,
      useFactory: (
        updates: ManageUpdates,
        watch: ReleasesWatch,
        tokens: ReleasesTokenStore,
        preferences: UpdatePreferencesStore,
        database: DatabaseProbe,
        backups: BackupCatalog,
        disk: DiskProbe,
        backupsConfiguration: BackupsConfiguration,
        files: FilesConfiguration,
        clock: Clock,
      ) =>
        new GetSystemStatus(
          updates,
          watch,
          tokens,
          preferences,
          database,
          backups,
          disk,
          { dataDisk: backupsConfiguration.folder, share: files.root },
          clock,
          backupsConfiguration.timeZone,
        ),
      inject: [
        ManageUpdates,
        ReleasesWatch,
        RELEASES_TOKEN_STORE,
        UPDATE_PREFERENCES_STORE,
        DATABASE_PROBE,
        BACKUP_CATALOG,
        DISK_PROBE,
        BACKUPS_CONFIGURATION,
        FILES_CONFIGURATION,
        CLOCK,
      ],
    },
    {
      provide: UpdatesSchedulers,
      useFactory: (
        watch: ReleasesWatch,
        updates: ManageUpdates,
        backups: BackupCatalog,
        clock: Clock,
        configuration: UpdatesConfiguration,
        backupsConfiguration: BackupsConfiguration,
      ) =>
        new UpdatesSchedulers(watch, updates, backups, clock, {
          backupMinute: configuration.backupMinute,
          timeZone: backupsConfiguration.timeZone,
        }),
      inject: [
        ReleasesWatch,
        ManageUpdates,
        BACKUP_CATALOG,
        CLOCK,
        UPDATES_CONFIGURATION,
        BACKUPS_CONFIGURATION,
      ],
    },
  ],
})
export class UpdatesModule {}
