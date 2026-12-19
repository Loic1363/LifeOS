import { dateTimeFormats } from "./date-time";
import { ENGLISH, type FormatContext } from "./format-context";

const BYTES_PER_STEP = 1024;
const ONE_DECIMAL_BELOW = 10;
const SECONDS_PER_MINUTE = 60;

export function fileFormats(context: FormatContext) {
  const { tools, words } = context;
  const { formatDayMonthYear, formatTime } = dateTimeFormats(context);

  function formatBytes(bytes: number): string {
    let value = Math.max(0, bytes);
    let unit = 0;
    while (value >= BYTES_PER_STEP && unit < words.files.byteUnits.length - 1) {
      value /= BYTES_PER_STEP;
      unit += 1;
    }
    const rounded =
      unit > 0 && value < ONE_DECIMAL_BELOW
        ? Math.round(value * 10) / 10
        : Math.round(value);
    return `${tools.figure(rounded)}${tools.unitSpace}${words.files.byteUnits[unit] ?? ""}`;
  }

  function formatDriveSpace(freeBytes: number, totalBytes: number): string {
    return words.files.driveSpace(
      formatBytes(freeBytes),
      formatBytes(totalBytes),
    );
  }

  function formatFileDate(date: Date): string {
    return `${formatDayMonthYear(date)}, ${formatTime(date)}`;
  }

  function formatItemCount(count: number): string {
    return tools.count(count, words.nouns.item);
  }

  function formatSelectedCount(count: number): string {
    return words.files.selected(count);
  }

  function formatTransferProgress(
    sentBytes: number,
    totalBytes: number,
  ): string {
    return words.files.progress(
      formatBytes(sentBytes),
      formatBytes(totalBytes),
    );
  }

  function formatRetryDelay(seconds: number): string {
    if (seconds < SECONDS_PER_MINUTE) {
      return `${String(Math.max(1, Math.ceil(seconds)))}${tools.unitSpace}s`;
    }
    return `${String(Math.ceil(seconds / SECONDS_PER_MINUTE))}${tools.unitSpace}min`;
  }

  function formatSearchDuration(milliseconds: number): string {
    return `${tools.fixed(milliseconds / 1000, 1)}${tools.unitSpace}s`;
  }

  return {
    formatBytes,
    formatDriveSpace,
    formatFileDate,
    formatItemCount,
    formatSelectedCount,
    formatTransferProgress,
    formatRetryDelay,
    formatSearchDuration,
  };
}

export const {
  formatBytes,
  formatDriveSpace,
  formatFileDate,
  formatItemCount,
  formatSelectedCount,
  formatTransferProgress,
  formatRetryDelay,
  formatSearchDuration,
} = fileFormats(ENGLISH);
