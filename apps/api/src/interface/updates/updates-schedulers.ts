import {
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";
import type { BackupCatalog } from "../../application/about/about-ports.js";
import type { Clock } from "../../application/clock.js";
import type { ManageUpdates } from "../../application/updates/manage-updates.js";
import type { ReleasesWatch } from "../../application/updates/releases-watch.js";
import { nextAutomaticRun } from "../../domain/updates/update-schedule.js";

export const RELEASES_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const FIRST_RELEASES_CHECK_DELAY_MS = 5_000;

export interface AutomaticSchedule {
  readonly backupMinute: number;
  readonly timeZone: string;
}

export class UpdatesSchedulers
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger("Updates");
  private readonly timers = new Set<NodeJS.Timeout>();

  constructor(
    private readonly watch: ReleasesWatch,
    private readonly updates: ManageUpdates,
    private readonly backups: BackupCatalog,
    private readonly clock: Clock,
    private readonly schedule: AutomaticSchedule,
  ) {}

  private later(delay: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, delay);
    timer.unref();
    this.timers.add(timer);
  }

  onApplicationBootstrap(): void {
    this.later(FIRST_RELEASES_CHECK_DELAY_MS, () => {
      this.checkReleases();
    });
    this.planAutomaticRun();
  }

  onApplicationShutdown(): void {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  private checkReleases(): void {
    this.watch
      .refresh()
      .then((snapshot) => {
        this.logger.log(
          `Releases: ${snapshot.status}, ${String(snapshot.releases.length)} known`,
        );
      })
      .catch((error: unknown) => {
        this.logger.error(
          `Reading the releases failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      })
      .finally(() => {
        this.later(RELEASES_CHECK_INTERVAL_MS, () => {
          this.checkReleases();
        });
      });
  }

  private planAutomaticRun(): void {
    const now = this.clock.now();
    const next = nextAutomaticRun(
      now,
      this.schedule.backupMinute,
      this.schedule.timeZone,
    );
    this.later(next.getTime() - now.getTime(), () => {
      this.runAutomaticUpdate();
    });
  }

  private runAutomaticUpdate(): void {
    this.backups
      .list()
      .then((backups) => this.updates.runAutomaticUpdate(backups))
      .then((outcome) => {
        this.logger.log(`Automatic update: ${outcome}`);
      })
      .catch((error: unknown) => {
        this.logger.error(
          `The automatic update failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      })
      .finally(() => {
        this.planAutomaticRun();
      });
  }
}
