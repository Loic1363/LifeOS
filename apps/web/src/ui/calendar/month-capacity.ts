import { calendarMetricsPx, spacingUnitPx } from "../../style";

export const FALLBACK_MONTH_CAPACITY = 3;

export function monthCapacity(cellHeight: number): number {
  if (cellHeight <= 0) {
    return FALLBACK_MONTH_CAPACITY;
  }
  const available = cellHeight - calendarMetricsPx.monthDay - 2 * spacingUnitPx;
  return Math.max(1, Math.floor(available / calendarMetricsPx.monthLine));
}
