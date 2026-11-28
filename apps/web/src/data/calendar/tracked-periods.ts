import type { CalendarDateText } from "@lifeos/contracts";

export type TrackedFrom = CalendarDateText | null | undefined;

export interface DatedPeriod {
  readonly to: CalendarDateText;
}

export interface DatedDay {
  readonly date: CalendarDateText;
}

export function periodsSince<Period extends DatedPeriod>(
  periods: readonly Period[],
  start: TrackedFrom,
): readonly Period[] {
  return start == null
    ? periods
    : periods.filter((period) => period.to >= start);
}

export function daysSince<Day extends DatedDay>(
  days: readonly Day[],
  start: TrackedFrom,
): readonly Day[] {
  return start == null ? days : days.filter((day) => day.date >= start);
}
