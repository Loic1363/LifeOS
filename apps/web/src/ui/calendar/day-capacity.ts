import { defaultScale, type ThemeScale } from "../../style";

export const FALLBACK_LINES = 3;

export type DayCellScale = Pick<
  ThemeScale,
  "calendarMetricsPx" | "spacingUnitPx"
>;

export interface ShownLines {
  readonly shown: number;
  readonly more: number;
}

export function linesThatFit(
  cellHeight: number,
  { calendarMetricsPx, spacingUnitPx }: DayCellScale = defaultScale,
): number {
  if (cellHeight <= 0) {
    return FALLBACK_LINES;
  }
  const available = cellHeight - calendarMetricsPx.monthDay - 2 * spacingUnitPx;
  return Math.max(1, Math.floor(available / calendarMetricsPx.monthLine));
}

export function shownLines(count: number, capacity: number): ShownLines {
  if (count <= capacity) {
    return { shown: count, more: 0 };
  }
  const shown = Math.max(0, capacity - 1);
  return { shown, more: count - shown };
}
