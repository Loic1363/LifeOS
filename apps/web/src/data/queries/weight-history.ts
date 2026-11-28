import {
  DAY_RANGE_MAX_DAYS,
  type CalendarDateText,
  type DaySummary,
} from "@lifeos/contracts";
import type { DayRange } from "../endpoints/endpoints";
import { addDays, isBefore } from "../calendar/calendar-day";

export interface EarlierWeight {
  readonly date: CalendarDateText;
  readonly weightKg: number;
}

const DAYS_BEFORE_THE_LAST = DAY_RANGE_MAX_DAYS - 1;

function windowEndingOn(day: CalendarDateText): DayRange {
  return { from: addDays(day, -DAYS_BEFORE_THE_LAST), to: day };
}

export function weightHistoryRange(
  selectedDay: CalendarDateText,
  latestDay: CalendarDateText,
): DayRange {
  const recent = windowEndingOn(latestDay);
  return isBefore(selectedDay, recent.from)
    ? windowEndingOn(selectedDay)
    : recent;
}

export function lastWeightBefore(
  summaries: readonly DaySummary[],
  day: CalendarDateText,
): EarlierWeight | null {
  let latest: EarlierWeight | null = null;
  for (const summary of summaries) {
    if (
      summary.weightKg !== null &&
      !summary.weightEstimated &&
      isBefore(summary.date, day) &&
      (latest === null || isBefore(latest.date, summary.date))
    ) {
      latest = { date: summary.date, weightKg: summary.weightKg };
    }
  }
  return latest;
}
