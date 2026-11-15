import {
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";
import {
  STARTUP_SYNC_FRESHNESS_MILLISECONDS,
  type SyncScheduleDecision,
} from "../../application/garmin/sync-schedule.js";
import type { SyncGarmin } from "../../application/garmin/sync-garmin.js";
import { errorNameOf } from "./garmin-sync-logging.js";

const MILLISECONDS_PER_MINUTE = 60_000;

const OFF_REASONS = {
  not_configured: "no Garmin Personal API key is configured",
  interval_zero: "GARMIN_SYNC_INTERVAL_MINUTES is 0",
} as const;

export class GarminSyncScheduler
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger("GarminSync");
  private firstRun: NodeJS.Timeout | null = null;
  private repeatedRuns: NodeJS.Timeout | null = null;

  constructor(
    private readonly syncGarmin: SyncGarmin,
    private readonly decision: SyncScheduleDecision,
  ) {}

  isActive(): boolean {
    return this.firstRun !== null || this.repeatedRuns !== null;
  }

  onApplicationBootstrap(): void {
    if (!this.decision.enabled) {
      this.logger.log(
        `Automatic Garmin sync is off: ${OFF_REASONS[this.decision.reason]}`,
      );
      return;
    }
    const { firstDelayMilliseconds, intervalMilliseconds } =
      this.decision.schedule;
    this.firstRun = setTimeout(() => {
      this.firstRun = null;
      this.runStartupSync();
      this.repeatedRuns = setInterval(() => {
        this.runScheduledSync();
      }, intervalMilliseconds);
      this.repeatedRuns.unref();
    }, firstDelayMilliseconds);
    this.firstRun.unref();
    this.logger.log(
      `Automatic Garmin sync every ${String(intervalMilliseconds / MILLISECONDS_PER_MINUTE)} min, first in ${String(firstDelayMilliseconds / MILLISECONDS_PER_MINUTE)} min`,
    );
  }

  onApplicationShutdown(): void {
    if (this.firstRun !== null) {
      clearTimeout(this.firstRun);
      this.firstRun = null;
    }
    if (this.repeatedRuns !== null) {
      clearInterval(this.repeatedRuns);
      this.repeatedRuns = null;
    }
  }

  private runStartupSync(): void {
    this.syncGarmin
      .startAfterStartup()
      .then((started) => {
        if (started === null) {
          this.logger.log(
            `Start-up Garmin sync skipped: the last successful sync finished less than ${String(STARTUP_SYNC_FRESHNESS_MILLISECONDS / MILLISECONDS_PER_MINUTE)} min ago`,
          );
        }
      })
      .catch((error: unknown) => {
        this.logger.error(
          `The start-up Garmin sync could not start (${errorNameOf(error)})`,
        );
      });
  }

  private runScheduledSync(): void {
    this.syncGarmin.start("scheduled").catch((error: unknown) => {
      this.logger.error(
        `The scheduled Garmin sync could not start (${errorNameOf(error)})`,
      );
    });
  }
}
