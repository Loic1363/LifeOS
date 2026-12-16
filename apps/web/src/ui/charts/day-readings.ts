import { formatLongDate } from "../../style";
import type { OverlaySeries } from "./overlay-model";

export const NO_VALUE_THAT_DAY = "No value";
export const DAY_VALUE_HEADING = "That day";
export const WEEK_AVERAGE_HEADING = "7-day average";

export function valueAt(
  values: readonly (number | null)[],
  index: number,
  formatValue: (value: number) => string,
): string {
  const value = values[index] ?? null;
  return value === null ? NO_VALUE_THAT_DAY : formatValue(value);
}

export function readingText(
  series: readonly OverlaySeries[],
  days: readonly Date[],
  index: number,
): string | undefined {
  const day = days[index];
  if (day === undefined) {
    return undefined;
  }
  const readings = series.map(({ label, values, averages, formatValue }) => {
    const average =
      averages === null
        ? ""
        : `, ${WEEK_AVERAGE_HEADING} ${valueAt(averages, index, formatValue)}`;
    return `${label} ${valueAt(values, index, formatValue)}${average}`;
  });
  return `${formatLongDate(day)}: ${readings.join("; ")}`;
}
