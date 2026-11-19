import {
  Inject,
  Logger,
  Module,
  type OnApplicationBootstrap,
} from "@nestjs/common";
import { CLOCK, type Clock } from "../../application/clock.js";
import {
  GARMIN_RECORD_REPOSITORY,
  type GarminRecordRepository,
} from "../../application/garmin/garmin-record-repository.js";
import {
  GARMIN_SOURCE,
  type GarminSource,
} from "../../application/garmin/garmin-source.js";
import {
  GARMIN_SYNC_LOG,
  type GarminSyncLog,
} from "../../application/garmin/garmin-sync-log.js";
import { GetGarminStatus } from "../../application/garmin/get-garmin-status.js";
import { ListGarminActivities } from "../../application/garmin/list-garmin-activities.js";
import { ListGarminDays } from "../../application/garmin/list-garmin-days.js";
import { ListRunningWeeks } from "../../application/garmin/list-running-weeks.js";
import { syncScheduleFor } from "../../application/garmin/sync-schedule.js";
import { SyncGarmin } from "../../application/garmin/sync-garmin.js";
import { MilestonesRunner } from "../../application/milestones/milestones-runner.js";
import { createGarminSource } from "../../infrastructure/garmin/create-garmin-source.js";
import { ClockModule } from "../clock/clock.module.js";
import {
  GARMIN_CONFIGURATION,
  type GarminConfiguration,
} from "../configuration/garmin-configuration.js";
import { MilestonesModule } from "../milestones/milestones.module.js";
import { MilestonesAfterGarminSync } from "../milestones/milestones-triggers.js";
import { RepositoryModule } from "../repository/repository.module.js";
import { GarminController } from "./garmin.controller.js";
import { GarminSyncScheduler } from "./garmin-sync-scheduler.js";
import {
  LoggingGarminSyncObserver,
  errorNameOf,
} from "./garmin-sync-logging.js";

const RECORDS_AND_CLOCK = [GARMIN_RECORD_REPOSITORY, CLOCK];

@Module({
  imports: [RepositoryModule, ClockModule, MilestonesModule],
  controllers: [GarminController],
  providers: [
    {
      provide: GARMIN_SOURCE,
      useFactory: (configuration: GarminConfiguration, clock: Clock) =>
        createGarminSource(
          { apiKey: configuration.apiKey, baseUrl: configuration.baseUrl },
          clock,
        ),
      inject: [GARMIN_CONFIGURATION, CLOCK],
    },
    {
      provide: SyncGarmin,
      useFactory: (
        source: GarminSource,
        records: GarminRecordRepository,
        syncLog: GarminSyncLog,
        clock: Clock,
        milestones: MilestonesRunner,
      ) =>
        new SyncGarmin(
          source,
          records,
          syncLog,
          clock,
          new MilestonesAfterGarminSync(
            new LoggingGarminSyncObserver(),
            milestones,
          ),
        ),
      inject: [
        GARMIN_SOURCE,
        GARMIN_RECORD_REPOSITORY,
        GARMIN_SYNC_LOG,
        CLOCK,
        MilestonesRunner,
      ],
    },
    {
      provide: GetGarminStatus,
      useFactory: (
        source: GarminSource,
        syncLog: GarminSyncLog,
        syncGarmin: SyncGarmin,
        configuration: GarminConfiguration,
        clock: Clock,
      ) =>
        new GetGarminStatus(
          source,
          syncLog,
          syncGarmin,
          configuration.keyExpiresOn,
          clock,
          configuration.syncIntervalMinutes,
        ),
      inject: [
        GARMIN_SOURCE,
        GARMIN_SYNC_LOG,
        SyncGarmin,
        GARMIN_CONFIGURATION,
        CLOCK,
      ],
    },
    {
      provide: ListGarminDays,
      useFactory: (records: GarminRecordRepository, clock: Clock) =>
        new ListGarminDays(records, clock),
      inject: RECORDS_AND_CLOCK,
    },
    {
      provide: ListGarminActivities,
      useFactory: (records: GarminRecordRepository, clock: Clock) =>
        new ListGarminActivities(records, clock),
      inject: RECORDS_AND_CLOCK,
    },
    {
      provide: ListRunningWeeks,
      useFactory: (records: GarminRecordRepository, clock: Clock) =>
        new ListRunningWeeks(records, clock),
      inject: RECORDS_AND_CLOCK,
    },
    {
      provide: GarminSyncScheduler,
      useFactory: (
        syncGarmin: SyncGarmin,
        source: GarminSource,
        configuration: GarminConfiguration,
      ) =>
        new GarminSyncScheduler(
          syncGarmin,
          syncScheduleFor(
            source.isConfigured(),
            configuration.syncIntervalMinutes,
          ),
        ),
      inject: [SyncGarmin, GARMIN_SOURCE, GARMIN_CONFIGURATION],
    },
  ],
})
export class GarminModule implements OnApplicationBootstrap {
  private readonly logger = new Logger("GarminSync");

  constructor(@Inject(SyncGarmin) private readonly syncGarmin: SyncGarmin) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const closed = await this.syncGarmin.closeInterrupted();
      if (closed > 0) {
        this.logger.warn(
          `Closed ${String(closed)} Garmin sync(s) left running by a previous process`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `Could not close interrupted Garmin syncs (${errorNameOf(error)})`,
      );
    }
  }
}
