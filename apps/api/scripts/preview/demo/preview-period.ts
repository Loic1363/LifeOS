import {
  type CalendarDate,
  addDays,
} from "../../../src/domain/calendar/calendar-date.ts";
import {
  DAYS_PER_WEEK,
  isoWeekday,
} from "../../../src/domain/calendar/iso-week.ts";

export const PREVIEW_DAYS = 120;
export const PREVIEW_SEED = 4200;

export interface PreviewDay {
  readonly date: CalendarDate;
  readonly daysAgo: number;
  readonly weekday: number;
  readonly progress: number;
}

export function previewDays(today: CalendarDate): readonly PreviewDay[] {
  return Array.from({ length: PREVIEW_DAYS }, (_, index) => {
    const daysAgo = PREVIEW_DAYS - 1 - index;
    const date = addDays(today, -daysAgo);
    return {
      date,
      daysAgo,
      weekday: isoWeekday(date),
      progress: index / (PREVIEW_DAYS - 1),
    };
  });
}

export function firstPreviewDay(today: CalendarDate): CalendarDate {
  return addDays(today, -(PREVIEW_DAYS - 1));
}

export function daysAgoFrom(
  today: CalendarDate,
  daysAgo: number,
): CalendarDate {
  return addDays(today, -daysAgo);
}

export function weekdayDaysAgo(today: CalendarDate, daysAgo: number): number {
  return isoWeekday(daysAgoFrom(today, daysAgo));
}

export function isOnWeeklyCycle(
  daysAgo: number,
  offsets: readonly number[],
): boolean {
  return offsets.includes(daysAgo % DAYS_PER_WEEK);
}

export function rounded(value: number, decimals = 0): number {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
}
