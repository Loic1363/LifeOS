import {
  type CalendarDate,
  calendarDateRange,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "./garmin-records.js";
import { type RunningTotal, runningTotal } from "./running-distance.js";

export interface GarminDay {
  readonly date: CalendarDate;
  readonly summary: GarminDailySummary | null;
  readonly sleep: GarminSleep | null;
  readonly running: RunningTotal;
}

function byDate<Item extends { readonly date: CalendarDate }>(
  items: readonly Item[],
): ReadonlyMap<string, Item> {
  return new Map(items.map((item) => [formatCalendarDate(item.date), item]));
}

export function garminDays(
  from: CalendarDate,
  to: CalendarDate,
  summaries: readonly GarminDailySummary[],
  sleeps: readonly GarminSleep[],
  activities: readonly GarminActivity[],
): readonly GarminDay[] {
  const summaryByDate = byDate(summaries);
  const sleepByDate = byDate(sleeps);
  return calendarDateRange(from, to).map((date) => {
    const key = formatCalendarDate(date);
    return {
      date,
      summary: summaryByDate.get(key) ?? null,
      sleep: sleepByDate.get(key) ?? null,
      running: runningTotal(activities, date, date),
    };
  });
}
