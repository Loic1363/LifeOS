import { defaultScale, type ThemeScale } from "../../style";

export const FALLBACK_MONTH_CAPACITY = 3;

export type MonthCellScale = Pick<
  ThemeScale,
  "calendarMetricsPx" | "spacingUnitPx"
>;

export function monthCapacity(
  cellHeight: number,
  { calendarMetricsPx, spacingUnitPx }: MonthCellScale = defaultScale,
): number {
  if (cellHeight <= 0) {
    return FALLBACK_MONTH_CAPACITY;
  }
  const available = cellHeight - calendarMetricsPx.monthDay - 2 * spacingUnitPx;
  return Math.max(1, Math.floor(available / calendarMetricsPx.monthLine));
}
