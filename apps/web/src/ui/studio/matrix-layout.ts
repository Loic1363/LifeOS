import { studioMatrixWeeks, studioShares, studioSizesPx } from "../../style";

export const DAYS_OF_A_WEEK = 7;

export interface MatrixLayout {
  readonly cell: number;
  readonly gap: number;
  readonly pitch: number;
  readonly weeks: number;
  readonly hiddenDays: number;
  readonly firstRow: number;
}

export interface MatrixSpace {
  readonly days: number;
  readonly firstRow: number;
  readonly width: number;
  readonly onPhone: boolean;
}

export function matrixLayoutOf({
  days,
  firstRow,
  width,
  onPhone,
}: MatrixSpace): MatrixLayout {
  const leastGap = onPhone
    ? studioSizesPx.matrixGapPhone
    : studioSizesPx.matrixGapLeast;
  const leastCell = onPhone
    ? studioSizesPx.matrixCellPhone
    : studioSizesPx.matrixCellLeast;
  const leastPitch = leastCell + leastGap;
  const room = Math.max(0, width - studioSizesPx.matrixNames + leastGap);
  const fitting = Math.max(1, Math.floor(room / leastPitch));
  const allWeeks = Math.ceil((firstRow + days) / DAYS_OF_A_WEEK);
  const weeks = Math.min(allWeeks, fitting);
  const hiddenDays =
    weeks === allWeeks ? 0 : (allWeeks - weeks) * DAYS_OF_A_WEEK - firstRow;
  const pitch = Math.max(
    leastPitch,
    Math.floor(room / Math.max(weeks, studioMatrixWeeks.least)),
  );
  const gap = Math.max(leastGap, Math.round(pitch * studioShares.matrixGap));
  return {
    cell: pitch - gap,
    gap,
    pitch,
    weeks,
    hiddenDays,
    firstRow: hiddenDays === 0 ? firstRow : 0,
  };
}

export interface MatrixPlace {
  readonly week: number;
  readonly row: number;
}

export function placeOfDay(index: number, firstRow: number): MatrixPlace {
  const slot = firstRow + index;
  return {
    week: Math.floor(slot / DAYS_OF_A_WEEK),
    row: slot % DAYS_OF_A_WEEK,
  };
}

export function dayAt(
  { week, row }: MatrixPlace,
  firstRow: number,
  days: number,
): number | null {
  if (row < 0 || row >= DAYS_OF_A_WEEK || week < 0) {
    return null;
  }
  const index = week * DAYS_OF_A_WEEK + row - firstRow;
  return index >= 0 && index < days ? index : null;
}

export interface MonthLabel {
  readonly week: number;
  readonly label: string;
}

export function monthLabelsOf(
  months: readonly string[],
  { firstRow, pitch }: Pick<MatrixLayout, "firstRow" | "pitch">,
  characterWidth: number,
): readonly MonthLabel[] {
  const starts = months.flatMap((label, index): MonthLabel[] =>
    index > 0 && months[index - 1] === label
      ? []
      : [{ week: placeOfDay(index, firstRow).week, label }],
  );
  return starts.filter(({ week, label }, index) => {
    const next = starts[index + 1];
    return (
      next === undefined ||
      (next.week - week) * pitch > (label.length + 1) * characterWidth
    );
  });
}
