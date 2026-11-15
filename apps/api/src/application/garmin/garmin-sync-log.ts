import type {
  GarminSyncCounts,
  GarminSyncEntry,
  GarminSyncErrorCode,
  GarminSyncOutcome,
  GarminSyncTrigger,
} from "../../domain/garmin/garmin-sync.js";
import type { DateRange } from "../../domain/garmin/sync-range.js";

export interface GarminSyncResult {
  readonly finishedAt: Date;
  readonly outcome: Exclude<GarminSyncOutcome, "running">;
  readonly errorCode: GarminSyncErrorCode | null;
  readonly requests: number;
  readonly counts: GarminSyncCounts;
}

export interface GarminSyncLog {
  start(
    trigger: GarminSyncTrigger,
    range: DateRange,
    startedAt: Date,
  ): Promise<GarminSyncEntry>;
  finish(id: number, result: GarminSyncResult): Promise<GarminSyncEntry>;
  latest(): Promise<GarminSyncEntry | null>;
  latestFinished(): Promise<GarminSyncEntry | null>;
  latestSucceeded(): Promise<GarminSyncEntry | null>;
  interruptRunning(finishedAt: Date): Promise<number>;
  removeAll(): Promise<void>;
}

export const GARMIN_SYNC_LOG = Symbol("GarminSyncLog");
