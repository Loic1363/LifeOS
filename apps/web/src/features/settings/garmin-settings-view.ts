import type { GarminStatusResponse } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatDayMonthYear } from "../../style";

export const CHECKING_CONNECTION = "Checking…";
export const NOT_SET_UP = "Not set up: no Garmin key on the server";
export const KEY_SET = "Key set on the server";
export const KEY_REJECTED = "Key rejected by Garmin";
export const AUTOMATIC_SYNC_OFF = "Off";
export const SYNC_NOW = "Sync now";

const MINUTES_PER_HOUR = 60;

function counted(count: number, one: string, many: string): string {
  return count === 1 ? `Every ${one}` : `Every ${String(count)} ${many}`;
}

export function connectionText(
  status: GarminStatusResponse | undefined,
): string {
  if (status === undefined) {
    return CHECKING_CONNECTION;
  }
  if (!status.configured) {
    return NOT_SET_UP;
  }
  return status.lastSync?.errorCode === "key_rejected" ? KEY_REJECTED : KEY_SET;
}

export function keyExpiryText(
  status: GarminStatusResponse | undefined,
): string | null {
  if (
    status === undefined ||
    status.keyExpiresOn === null ||
    status.keyDaysLeft === null
  ) {
    return null;
  }
  const date = formatDayMonthYear(toLocalDate(status.keyExpiresOn));
  return status.keyDaysLeft < 0 ? `Expired on ${date}` : `Expires on ${date}`;
}

export function syncIntervalText(minutes: number): string {
  if (minutes <= 0) {
    return AUTOMATIC_SYNC_OFF;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return counted(rest, "minute", "minutes");
  }
  return rest === 0
    ? counted(hours, "hour", "hours")
    : `Every ${String(hours)} h ${String(rest)} min`;
}

export function canSyncNow(status: GarminStatusResponse | undefined): boolean {
  return status?.configured === true && status.state !== "running";
}
