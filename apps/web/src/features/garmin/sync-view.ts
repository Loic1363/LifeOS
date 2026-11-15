import {
  GARMIN_KEY_EXPIRY_WARNING_DAYS,
  type GarminStatusResponse,
  type GarminSyncErrorCode,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatDayMonthYear, formatTimeAgo } from "../../style";
import type { SyncState } from "../../ui";

export const SYNC_ACTION_LABEL = "Sync Garmin";
export const SYNCING = "Syncing…";
export const CHECKING = "Checking Garmin…";
export const NEVER_SYNCED = "Never synced";
export const NOT_SET_UP = "Garmin not set up";
export const STATUS_UNAVAILABLE = "Garmin status unavailable";
export const START_FAILED = "Couldn't start the sync";

export const SYNC_ERROR_MESSAGES: Readonly<
  Record<GarminSyncErrorCode, string>
> = {
  not_configured: "No Garmin key on the server",
  key_rejected: "Garmin key rejected",
  rate_limited: "Garmin asked to wait",
  garmin_unavailable: "Garmin unavailable",
  unexpected_response: "Unexpected answer from Garmin",
  interrupted: "Sync interrupted",
};

export interface SyncViewSources {
  readonly status: GarminStatusResponse | undefined;
  readonly statusFailed: boolean;
  readonly starting: boolean;
  readonly startFailed: boolean;
  readonly now: Date;
}

export interface SyncView {
  readonly state: SyncState;
  readonly status: string;
}

function failureText(code: GarminSyncErrorCode | null): string {
  return `Sync failed: ${SYNC_ERROR_MESSAGES[code ?? "unexpected_response"]}`;
}

export function syncView({
  status,
  statusFailed,
  starting,
  startFailed,
  now,
}: SyncViewSources): SyncView {
  if (starting || status?.state === "running") {
    return { state: "running", status: SYNCING };
  }
  if (startFailed) {
    return { state: "error", status: START_FAILED };
  }
  if (status === undefined) {
    return statusFailed
      ? { state: "error", status: STATUS_UNAVAILABLE }
      : { state: "idle", status: CHECKING };
  }
  if (status.lastSync?.outcome === "failed") {
    return { state: "error", status: failureText(status.lastSync.errorCode) };
  }
  if (status.lastSuccessAt !== null) {
    return {
      state: "idle",
      status: `Synced ${formatTimeAgo(new Date(status.lastSuccessAt), now)}`,
    };
  }
  return {
    state: "idle",
    status: status.configured ? NEVER_SYNCED : NOT_SET_UP,
  };
}

export function keyExpiryNotice(
  status: GarminStatusResponse | undefined,
): string | null {
  if (
    status?.keyExpiresOn === undefined ||
    status.keyExpiresOn === null ||
    status.keyDaysLeft === null ||
    status.keyDaysLeft > GARMIN_KEY_EXPIRY_WARNING_DAYS
  ) {
    return null;
  }
  const date = formatDayMonthYear(toLocalDate(status.keyExpiresOn));
  const when =
    status.keyDaysLeft < 0 ? `expired on ${date}` : `expires on ${date}`;
  return `Your Garmin key ${when}. Create a new one in Garmin Connect and update the server.`;
}
