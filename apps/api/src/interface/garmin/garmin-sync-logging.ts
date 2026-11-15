import { Logger } from "@nestjs/common";
import type { GarminSyncObserver } from "../../application/garmin/sync-garmin.js";
import type {
  GarminSyncCounts,
  GarminSyncEntry,
} from "../../domain/garmin/garmin-sync.js";

export function errorNameOf(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

function countsText(counts: GarminSyncCounts): string {
  const resource = (name: string, created: number, updated: number) =>
    `${name} ${String(created)} created ${String(updated)} updated`;
  return [
    resource(
      "daily summaries",
      counts.dailySummaries.created,
      counts.dailySummaries.updated,
    ),
    resource("sleep", counts.sleep.created, counts.sleep.updated),
    resource(
      "activities",
      counts.activities.created,
      counts.activities.updated,
    ),
  ].join(", ");
}

export function syncSummaryText(entry: GarminSyncEntry): string {
  const outcome =
    entry.errorCode === null
      ? entry.outcome
      : `${entry.outcome} (${entry.errorCode})`;
  const requests = `${String(entry.requests)} ${entry.requests === 1 ? "request" : "requests"}`;
  return `Garmin sync ${String(entry.id)} (${entry.trigger}) ${outcome}: ${countsText(entry.counts)}; ${requests}`;
}

export class LoggingGarminSyncObserver implements GarminSyncObserver {
  private readonly logger = new Logger("GarminSync");

  syncFinished(entry: GarminSyncEntry): void {
    const text = syncSummaryText(entry);
    if (entry.outcome === "succeeded") {
      this.logger.log(text);
    } else {
      this.logger.warn(text);
    }
  }

  syncFailedUnexpectedly(entryId: number, error: unknown): void {
    this.logger.error(
      `Garmin sync ${String(entryId)} failed unexpectedly (${errorNameOf(error)})`,
    );
  }
}
