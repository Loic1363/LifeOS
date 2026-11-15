import type { CalendarDate } from "../calendar/calendar-date.js";

export const GARMIN_SYNC_TRIGGERS = ["manual", "scheduled"] as const;
export const GARMIN_SYNC_OUTCOMES = ["running", "succeeded", "failed"] as const;
export const GARMIN_SYNC_ERROR_CODES = [
  "not_configured",
  "key_rejected",
  "rate_limited",
  "garmin_unavailable",
  "unexpected_response",
  "interrupted",
] as const;

export type GarminSyncTrigger = (typeof GARMIN_SYNC_TRIGGERS)[number];
export type GarminSyncOutcome = (typeof GARMIN_SYNC_OUTCOMES)[number];
export type GarminSyncErrorCode = (typeof GARMIN_SYNC_ERROR_CODES)[number];

export interface UpsertCounts {
  readonly created: number;
  readonly updated: number;
}

export interface GarminSyncCounts {
  readonly dailySummaries: UpsertCounts;
  readonly sleep: UpsertCounts;
  readonly activities: UpsertCounts;
}

export interface GarminSyncEntry {
  readonly id: number;
  readonly trigger: GarminSyncTrigger;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly outcome: GarminSyncOutcome;
  readonly errorCode: GarminSyncErrorCode | null;
  readonly requests: number;
  readonly counts: GarminSyncCounts;
}

export const NO_UPSERTS: UpsertCounts = { created: 0, updated: 0 };

export const NO_SYNC_COUNTS: GarminSyncCounts = {
  dailySummaries: NO_UPSERTS,
  sleep: NO_UPSERTS,
  activities: NO_UPSERTS,
};

export function addUpserts(
  left: UpsertCounts,
  right: UpsertCounts,
): UpsertCounts {
  return {
    created: left.created + right.created,
    updated: left.updated + right.updated,
  };
}

export function isGarminSyncErrorCode(
  value: string | null,
): value is GarminSyncErrorCode {
  return (GARMIN_SYNC_ERROR_CODES as readonly (string | null)[]).includes(
    value,
  );
}
