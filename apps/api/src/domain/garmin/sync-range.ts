import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";

export const GARMIN_HISTORY_START = unsafeCalendarDate(2026, 4, 16);
export const RESYNC_OVERLAP_DAYS = 3;

export interface DateRange {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

function laterOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) >= 0 ? left : right;
}

function earlierOf(left: CalendarDate, right: CalendarDate): CalendarDate {
  return compareCalendarDates(left, right) <= 0 ? left : right;
}

export function syncRange(
  today: CalendarDate,
  lastSyncedThrough: CalendarDate | null,
): DateRange {
  const start =
    lastSyncedThrough === null
      ? GARMIN_HISTORY_START
      : addDays(lastSyncedThrough, -RESYNC_OVERLAP_DAYS);
  const from = earlierOf(laterOf(start, GARMIN_HISTORY_START), today);
  return { from, to: laterOf(today, from) };
}

export function chunkRange(
  range: DateRange,
  maximumDays: number,
): readonly DateRange[] {
  if (!Number.isInteger(maximumDays) || maximumDays < 1) {
    throw new Error("A chunk must cover at least one day");
  }
  const chunks: DateRange[] = [];
  let from = range.from;
  while (compareCalendarDates(from, range.to) <= 0) {
    const to = earlierOf(addDays(from, maximumDays - 1), range.to);
    chunks.push({ from, to });
    from = addDays(to, 1);
  }
  return chunks;
}
