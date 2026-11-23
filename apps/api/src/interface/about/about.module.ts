import { Module } from "@nestjs/common";
import {
  BACKUP_CATALOG,
  type BackupCatalog,
  type BuildInfo,
  MIGRATION_LEVEL_PROBE,
  type MigrationLevelProbe,
} from "../../application/about/about-ports.js";
import { GetAbout } from "../../application/about/get-about.js";
import { CLOCK, type Clock } from "../../application/clock.js";
import { FolderBackupCatalog } from "../../infrastructure/backups/folder-backup-catalog.js";
import type { PrismaClient } from "../../infrastructure/database/generated/prisma/client.js";
import { PrismaMigrationLevelProbe } from "../../infrastructure/database/prisma-migration-level-probe.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  BACKUPS_CONFIGURATION,
  type BackupsConfiguration,
} from "../configuration/backups-configuration.js";
import { BUILD_CONFIGURATION } from "../configuration/build-configuration.js";
import { DatabaseModule, PRISMA_CLIENT } from "../database/database.module.js";
import { AboutController } from "./about.controller.js";

@Module({
  imports: [DatabaseModule, ClockModule],
  controllers: [AboutController],
  providers: [
    {
      provide: MIGRATION_LEVEL_PROBE,
      useFactory: (prisma: PrismaClient) =>
        new PrismaMigrationLevelProbe(prisma),
      inject: [PRISMA_CLIENT],
    },
    {
      provide: BACKUP_CATALOG,
      useFactory: (configuration: BackupsConfiguration) =>
        new FolderBackupCatalog(configuration.folder),
      inject: [BACKUPS_CONFIGURATION],
    },
    {
      provide: GetAbout,
      useFactory: (
        build: BuildInfo,
        migrations: MigrationLevelProbe,
        backups: BackupCatalog,
        clock: Clock,
        configuration: BackupsConfiguration,
      ) =>
        new GetAbout(build, migrations, backups, clock, configuration.timeZone),
      inject: [
        BUILD_CONFIGURATION,
        MIGRATION_LEVEL_PROBE,
        BACKUP_CATALOG,
        CLOCK,
        BACKUPS_CONFIGURATION,
      ],
    },
  ],
})
export class AboutModule {}
