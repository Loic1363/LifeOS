export const FIRST_SCHEDULED_SYNC_DELAY_MILLISECONDS = 60_000;

const MILLISECONDS_PER_MINUTE = 60_000;

export const STARTUP_SYNC_FRESHNESS_MILLISECONDS = 30 * MILLISECONDS_PER_MINUTE;

export interface SyncSchedule {
  readonly firstDelayMilliseconds: number;
  readonly intervalMilliseconds: number;
}

export type SyncScheduleDecision =
  | { readonly enabled: true; readonly schedule: SyncSchedule }
  | {
      readonly enabled: false;
      readonly reason: "not_configured" | "interval_zero";
    };

export function syncScheduleFor(
  configured: boolean,
  intervalMinutes: number,
): SyncScheduleDecision {
  if (!configured) {
    return { enabled: false, reason: "not_configured" };
  }
  if (intervalMinutes <= 0) {
    return { enabled: false, reason: "interval_zero" };
  }
  return {
    enabled: true,
    schedule: {
      firstDelayMilliseconds: FIRST_SCHEDULED_SYNC_DELAY_MILLISECONDS,
      intervalMilliseconds: intervalMinutes * MILLISECONDS_PER_MINUTE,
    },
  };
}

export function isStartupSyncDue(
  lastSucceededFinishedAt: Date | null,
  now: Date,
): boolean {
  return (
    lastSucceededFinishedAt === null ||
    now.getTime() - lastSucceededFinishedAt.getTime() >=
      STARTUP_SYNC_FRESHNESS_MILLISECONDS
  );
}
