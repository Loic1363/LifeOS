import {
  GARMIN_KEY_EXPIRY_WARNING_DAYS,
  type GarminStatusResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";
import type { SyncState } from "../../ui";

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

export function syncView(
  { status, statusFailed, starting, startFailed, now }: SyncViewSources,
  { messages, formats }: Wording,
): SyncView {
  const words = messages.garmin;
  if (starting || status?.state === "running") {
    return { state: "running", status: words.syncing };
  }
  if (startFailed) {
    return { state: "error", status: words.startFailed };
  }
  if (status === undefined) {
    return statusFailed
      ? { state: "error", status: words.statusUnavailable }
      : { state: "idle", status: words.checking };
  }
  if (status.lastSync?.outcome === "failed") {
    const reason = status.lastSync.errorCode ?? "unexpected_response";
    return { state: "error", status: words.failed(words.errors[reason]) };
  }
  if (status.lastSuccessAt !== null) {
    return {
      state: "idle",
      status: words.synced(
        formats.formatTimeAgo(new Date(status.lastSuccessAt), now),
      ),
    };
  }
  return {
    state: "idle",
    status: status.configured ? words.neverSynced : words.notSetUp,
  };
}

export function keyExpiryNotice(
  status: GarminStatusResponse | undefined,
  { messages, formats }: Wording,
): string | null {
  if (
    status?.keyExpiresOn === undefined ||
    status.keyExpiresOn === null ||
    status.keyDaysLeft === null ||
    status.keyDaysLeft > GARMIN_KEY_EXPIRY_WARNING_DAYS
  ) {
    return null;
  }
  const date = formats.formatDayMonthYear(toLocalDate(status.keyExpiresOn));
  return status.keyDaysLeft < 0
    ? messages.garmin.keyExpired(date)
    : messages.garmin.keyExpires(date);
}
