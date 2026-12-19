import type { Wording } from "../../style";
import type { OverlaySeries } from "./overlay-model";

export function valueAt(
  values: readonly (number | null)[],
  index: number,
  formatValue: (value: number) => string,
  { messages }: Wording,
): string {
  const value = values[index] ?? null;
  return value === null ? messages.charts.noValue : formatValue(value);
}

export function readingWithAverage(
  reading: string,
  average: string | null,
  { messages }: Wording,
): string {
  return average === null
    ? reading
    : `${reading}, ${messages.charts.weekAverage} ${average}`;
}

export function readingText(
  series: readonly OverlaySeries[],
  days: readonly Date[],
  index: number,
  wording: Wording,
): string | undefined {
  const day = days[index];
  if (day === undefined) {
    return undefined;
  }
  const { reading, readings } = wording.messages.charts;
  const spoken = series.map(({ label, values, averages, formatValue }) =>
    readingWithAverage(
      `${label} ${valueAt(values, index, formatValue, wording)}`,
      averages === null ? null : valueAt(averages, index, formatValue, wording),
      wording,
    ),
  );
  return reading(wording.formats.formatLongDate(day), readings(spoken));
}
