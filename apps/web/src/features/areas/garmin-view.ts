import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatDate, formatDayMonth } from "../../style";
import type { ChartBar } from "../../ui";

export const NO_GARMIN_DATA_YET =
  "No Garmin data yet. Sync Garmin to import it.";

export function garminDayBar(
  day: GarminDay,
  value: number,
  valueText: string,
  extra: Partial<Pick<ChartBar, "low" | "segments">> = {},
): ChartBar {
  const date = toLocalDate(day.date);
  return {
    key: day.date,
    label: String(date.getDate()),
    title: formatDate(date),
    value,
    valueText,
    ...extra,
  };
}

export function periodOfDays(days: readonly { date: CalendarDateText }[]) {
  const first = days[0];
  const last = days.at(-1);
  return first === undefined || last === undefined
    ? "No day"
    : `${String(days.length)} days from ${formatDayMonth(toLocalDate(first.date))} to ${formatDayMonth(toLocalDate(last.date))}`;
}

export function averageOf(values: readonly number[]): number | null {
  return values.length === 0
    ? null
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function presentValues<Item>(
  items: readonly Item[],
  valueOf: (item: Item) => number | null,
): readonly number[] {
  return items.flatMap((item) => {
    const value = valueOf(item);
    return value === null ? [] : [value];
  });
}

export function lastDays<Item>(
  items: readonly Item[],
  count: number,
): readonly Item[] {
  return items.slice(Math.max(0, items.length - count));
}
