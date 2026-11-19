import { formatDayMonthYear, formatTime } from "./date-time";

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;
const BYTES_PER_STEP = 1024;
const ONE_DECIMAL_BELOW = 10;
const SECONDS_PER_MINUTE = 60;

export function formatBytes(bytes: number): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= BYTES_PER_STEP && unit < BYTE_UNITS.length - 1) {
    value /= BYTES_PER_STEP;
    unit += 1;
  }
  const rounded =
    unit > 0 && value < ONE_DECIMAL_BELOW
      ? Math.round(value * 10) / 10
      : Math.round(value);
  return `${String(rounded)} ${BYTE_UNITS[unit] ?? "B"}`;
}

export function formatDriveSpace(
  freeBytes: number,
  totalBytes: number,
): string {
  return `${formatBytes(freeBytes)} free of ${formatBytes(totalBytes)}`;
}

export function formatFileDate(date: Date): string {
  return `${formatDayMonthYear(date)}, ${formatTime(date)}`;
}

export function formatItemCount(count: number): string {
  return count === 1 ? "1 item" : `${String(count)} items`;
}

export function formatSelectedCount(count: number): string {
  return `${String(count)} selected`;
}

export function formatTransferProgress(
  sentBytes: number,
  totalBytes: number,
): string {
  return `${formatBytes(sentBytes)} of ${formatBytes(totalBytes)}`;
}

export function formatRetryDelay(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) {
    return `${String(Math.max(1, Math.ceil(seconds)))} s`;
  }
  return `${String(Math.ceil(seconds / SECONDS_PER_MINUTE))} min`;
}

export function formatSearchDuration(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}
