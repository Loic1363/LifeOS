import type {
  GarminSyncLog,
  GarminSyncResult,
} from "../src/application/garmin/garmin-sync-log.js";
import {
  type GarminSyncEntry,
  type GarminSyncTrigger,
  NO_SYNC_COUNTS,
} from "../src/domain/garmin/garmin-sync.js";
import type { DateRange } from "../src/domain/garmin/sync-range.js";

export class FakeGarminSyncLog implements GarminSyncLog {
  readonly entries: GarminSyncEntry[] = [];

  constructor(entries: readonly GarminSyncEntry[] = []) {
    this.entries.push(...entries);
  }

  start(
    trigger: GarminSyncTrigger,
    range: DateRange,
    startedAt: Date,
  ): Promise<GarminSyncEntry> {
    const entry: GarminSyncEntry = {
      id: this.entries.length + 1,
      trigger,
      startedAt,
      finishedAt: null,
      from: range.from,
      to: range.to,
      outcome: "running",
      errorCode: null,
      requests: 0,
      counts: NO_SYNC_COUNTS,
    };
    this.entries.push(entry);
    return Promise.resolve(entry);
  }

  finish(id: number, result: GarminSyncResult): Promise<GarminSyncEntry> {
    const index = this.entries.findIndex((entry) => entry.id === id);
    const current = this.entries[index];
    if (current === undefined) {
      return Promise.reject(new Error(`No sync ${String(id)}`));
    }
    const finished: GarminSyncEntry = { ...current, ...result };
    this.entries[index] = finished;
    return Promise.resolve(finished);
  }

  latest(): Promise<GarminSyncEntry | null> {
    return Promise.resolve(this.newestWhere(() => true));
  }

  latestFinished(): Promise<GarminSyncEntry | null> {
    return Promise.resolve(
      this.newestWhere((entry) => entry.outcome !== "running"),
    );
  }

  latestSucceeded(): Promise<GarminSyncEntry | null> {
    return Promise.resolve(
      this.newestWhere((entry) => entry.outcome === "succeeded"),
    );
  }

  interruptRunning(finishedAt: Date): Promise<number> {
    let count = 0;
    this.entries.forEach((entry, index) => {
      if (entry.outcome === "running") {
        this.entries[index] = {
          ...entry,
          outcome: "failed",
          errorCode: "interrupted",
          finishedAt,
        };
        count += 1;
      }
    });
    return Promise.resolve(count);
  }

  removeAll(): Promise<void> {
    this.entries.length = 0;
    return Promise.resolve();
  }

  private newestWhere(
    accept: (entry: GarminSyncEntry) => boolean,
  ): GarminSyncEntry | null {
    return [...this.entries].reverse().find(accept) ?? null;
  }
}
