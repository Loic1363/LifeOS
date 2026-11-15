import {
  type GarminSyncCounts,
  type GarminSyncEntry,
  type GarminSyncErrorCode,
  type GarminSyncTrigger,
  NO_SYNC_COUNTS,
  type UpsertCounts,
  addUpserts,
} from "../../domain/garmin/garmin-sync.js";
import { type DateRange, syncRange } from "../../domain/garmin/sync-range.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import type { GarminRecordRepository } from "./garmin-record-repository.js";
import {
  type GarminSource,
  GarminSourceError,
  isGarminSourceError,
} from "./garmin-source.js";
import type { GarminSyncLog } from "./garmin-sync-log.js";
import { StoreGarminRecords } from "./store-garmin-records.js";
import { isStartupSyncDue } from "./sync-schedule.js";

export interface StartedGarminSync {
  readonly entry: GarminSyncEntry;
  readonly alreadyRunning: boolean;
  readonly completion: Promise<GarminSyncEntry>;
}

export interface GarminSyncObserver {
  syncFinished(entry: GarminSyncEntry): void;
  syncFailedUnexpectedly(entryId: number, error: unknown): void;
}

export const SILENT_GARMIN_SYNC_OBSERVER: GarminSyncObserver = {
  syncFinished: () => undefined,
  syncFailedUnexpectedly: () => undefined,
};

type Resource = keyof GarminSyncCounts;

class SyncTally {
  private counts: GarminSyncCounts = NO_SYNC_COUNTS;

  add(resource: Resource, upserts: UpsertCounts): void {
    this.counts = {
      ...this.counts,
      [resource]: addUpserts(this.counts[resource], upserts),
    };
  }

  get total(): GarminSyncCounts {
    return this.counts;
  }
}

function failureCodeOf(error: unknown): GarminSyncErrorCode {
  return isGarminSourceError(error) ? error.code : "unexpected_response";
}

export class SyncGarmin {
  private starting: Promise<StartedGarminSync> | null = null;
  private runningEntry: GarminSyncEntry | null = null;
  private readonly store: StoreGarminRecords;

  constructor(
    private readonly source: GarminSource,
    records: GarminRecordRepository,
    private readonly syncLog: GarminSyncLog,
    private readonly clock: Clock,
    private readonly observer: GarminSyncObserver = SILENT_GARMIN_SYNC_OBSERVER,
  ) {
    this.store = new StoreGarminRecords(records, clock);
  }

  running(): GarminSyncEntry | null {
    return this.runningEntry;
  }

  start(trigger: GarminSyncTrigger): Promise<StartedGarminSync> {
    if (this.starting !== null) {
      return this.starting.then((started) => ({
        ...started,
        entry: this.runningEntry ?? started.entry,
        alreadyRunning: true,
      }));
    }
    const starting = this.begin(trigger);
    this.starting = starting;
    starting.catch(() => {
      if (this.starting === starting) {
        this.starting = null;
      }
    });
    return starting;
  }

  async startAfterStartup(): Promise<StartedGarminSync | null> {
    const lastSucceeded = await this.syncLog.latestSucceeded();
    const due = isStartupSyncDue(
      lastSucceeded?.finishedAt ?? null,
      this.clock.now(),
    );
    return due ? this.start("scheduled") : null;
  }

  closeInterrupted(): Promise<number> {
    return this.syncLog.interruptRunning(this.clock.now());
  }

  private async begin(trigger: GarminSyncTrigger): Promise<StartedGarminSync> {
    const startedAt = this.clock.now();
    const lastSucceeded = await this.syncLog.latestSucceeded();
    const range = syncRange(today(this.clock), lastSucceeded?.to ?? null);
    const entry = await this.syncLog.start(trigger, range, startedAt);
    this.runningEntry = entry;
    const completion = this.run(entry, range).finally(() => {
      this.runningEntry = null;
      this.starting = null;
    });
    return { entry, alreadyRunning: false, completion };
  }

  private async run(
    entry: GarminSyncEntry,
    range: DateRange,
  ): Promise<GarminSyncEntry> {
    const requestsBefore = this.source.requestsMade();
    const tally = new SyncTally();
    let errorCode: GarminSyncErrorCode | null = null;
    try {
      await this.importRange(range, tally);
    } catch (error) {
      errorCode = failureCodeOf(error);
      if (!isGarminSourceError(error)) {
        this.observer.syncFailedUnexpectedly(entry.id, error);
      }
    }
    const finished = await this.syncLog.finish(entry.id, {
      finishedAt: this.clock.now(),
      outcome: errorCode === null ? "succeeded" : "failed",
      errorCode,
      requests: this.source.requestsMade() - requestsBefore,
      counts: tally.total,
    });
    this.observer.syncFinished(finished);
    return finished;
  }

  private async importRange(range: DateRange, tally: SyncTally): Promise<void> {
    if (!this.source.isConfigured()) {
      throw new GarminSourceError(
        "not_configured",
        "No Garmin Personal API key is configured",
      );
    }
    for await (const batch of this.source.dailySummaries(range)) {
      tally.add("dailySummaries", await this.store.dailySummaries(batch));
    }
    for await (const batch of this.source.sleeps(range)) {
      tally.add("sleep", await this.store.sleeps(batch));
    }
    for await (const batch of this.source.activities(range)) {
      tally.add("activities", await this.store.activities(batch));
    }
  }
}
