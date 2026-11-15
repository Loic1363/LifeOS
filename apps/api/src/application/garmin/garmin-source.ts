import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import type { GarminSyncErrorCode } from "../../domain/garmin/garmin-sync.js";
import type { DateRange } from "../../domain/garmin/sync-range.js";

export type GarminSourceErrorCode = Exclude<GarminSyncErrorCode, "interrupted">;

export class GarminSourceError extends Error {
  readonly code: GarminSourceErrorCode;

  constructor(code: GarminSourceErrorCode, message: string) {
    super(message);
    this.name = "GarminSourceError";
    this.code = code;
  }
}

export function isGarminSourceError(
  error: unknown,
): error is GarminSourceError {
  return error instanceof GarminSourceError;
}

export interface GarminSource {
  isConfigured(): boolean;
  requestsMade(): number;
  dailySummaries(
    range: DateRange,
  ): AsyncIterable<readonly GarminDailySummary[]>;
  sleeps(range: DateRange): AsyncIterable<readonly GarminSleep[]>;
  activities(range: DateRange): AsyncIterable<readonly GarminActivity[]>;
}

export const GARMIN_SOURCE = Symbol("GarminSource");

export const UNCONFIGURED_GARMIN_SOURCE: GarminSource = {
  isConfigured: () => false,
  requestsMade: () => 0,
  dailySummaries: refuseUnconfigured,
  sleeps: refuseUnconfigured,
  activities: refuseUnconfigured,
};

function refuseUnconfigured(): AsyncIterable<never> {
  return {
    [Symbol.asyncIterator]: () => ({
      next: () =>
        Promise.reject(
          new GarminSourceError(
            "not_configured",
            "No Garmin Personal API key is configured",
          ),
        ),
    }),
  };
}
