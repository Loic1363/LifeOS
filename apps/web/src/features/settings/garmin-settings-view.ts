import type { GarminStatusResponse } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";

const MINUTES_PER_HOUR = 60;

export function connectionText(
  status: GarminStatusResponse | undefined,
  { messages }: Wording,
): string {
  const words = messages.garmin.settings;
  if (status === undefined) {
    return words.checkingConnection;
  }
  if (!status.configured) {
    return words.notSetUp;
  }
  return status.lastSync?.errorCode === "key_rejected"
    ? words.keyRejected
    : words.keySet;
}

export function keyExpiryText(
  status: GarminStatusResponse | undefined,
  { messages, formats }: Wording,
): string | null {
  const words = messages.garmin.settings;
  if (
    status === undefined ||
    status.keyExpiresOn === null ||
    status.keyDaysLeft === null
  ) {
    return null;
  }
  const date = formats.formatDayMonthYear(toLocalDate(status.keyExpiresOn));
  return status.keyDaysLeft < 0 ? words.expiredOn(date) : words.expiresOn(date);
}

export function syncIntervalText(
  minutes: number,
  { messages }: Wording,
): string {
  const words = messages.garmin.settings;
  if (minutes <= 0) {
    return words.off;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) {
    return words.everyMinutes(rest);
  }
  return rest === 0
    ? words.everyHours(hours)
    : words.everyHoursAndMinutes(hours, rest);
}

export function canSyncNow(status: GarminStatusResponse | undefined): boolean {
  return status?.configured === true && status.state !== "running";
}
