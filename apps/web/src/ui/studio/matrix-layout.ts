import {
  studioMatrixWeeks,
  studioShares,
  studioSizesPx,
  studioTabsMatrixWeeks,
  studioTabsSizesPx,
} from "../../style";
import { wholeColumnsIn } from "../charts/whole-columns";

export const DAYS_OF_A_WEEK = 7;

export interface MatrixLayout {
  readonly cell: number;
  readonly gap: number;
  readonly pitch: number;
  readonly weeks: number;
  readonly names: number;
  readonly hiddenDays: number;
  readonly firstRow: number;
}

export interface MatrixSpace {
  readonly days: number;
  readonly firstRow: number;
  readonly width: number;
  readonly onPhone: boolean;
  readonly inTabs?: boolean;
  readonly numbered?: boolean;
}

interface MatrixRules {
  readonly leastCell: number;
  readonly leastGap: number;
  readonly names: number;
  readonly fewestWeeks: number;
  readonly mostWeeks: number;
  readonly largestPitch: number;
}

function windowRules(onPhone: boolean): MatrixRules {
  return {
    leastCell: onPhone
      ? studioSizesPx.matrixCellPhone
      : studioSizesPx.matrixCellLeast,
    leastGap: onPhone
      ? studioSizesPx.matrixGapPhone
      : studioSizesPx.matrixGapLeast,
    names: studioSizesPx.matrixNames,
    fewestWeeks: studioMatrixWeeks.least,
    mostWeeks: Infinity,
    largestPitch: Infinity,
  };
}

function tabsRules(onPhone: boolean, numbered: boolean): MatrixRules {
  const sizes = studioTabsSizesPx;
  const [leastCell, leastGap] = onPhone
    ? [sizes.matrixCellPhone, sizes.matrixGapPhone]
    : numbered
      ? [sizes.matrixCellNumbered, sizes.matrixGapNumbered]
      : [sizes.matrixCellLeast, sizes.matrixGapLeast];
  return {
    leastCell,
    leastGap,
    names: onPhone ? 0 : sizes.matrixNames,
    fewestWeeks: 1,
    mostWeeks: numbered ? studioTabsMatrixWeeks.most : Infinity,
    largestPitch: sizes.matrixPitch,
  };
}

export function matrixLayoutOf({
  days,
  firstRow,
  width,
  onPhone,
  inTabs = false,
  numbered = false,
}: MatrixSpace): MatrixLayout {
  const { leastCell, leastGap, names, fewestWeeks, mostWeeks, largestPitch } =
    inTabs ? tabsRules(onPhone, numbered) : windowRules(onPhone);
  const leastPitch = leastCell + leastGap;
  const room = Math.max(0, width - names + leastGap);
  const fitting = Math.min(
    mostWeeks,
    Math.max(
      1,
      wholeColumnsIn({
        width: width - names,
        column: leastCell,
        gap: leastGap,
      }),
    ),
  );
  const allWeeks = Math.ceil((firstRow + days) / DAYS_OF_A_WEEK);
  const weeks = Math.min(allWeeks, fitting);
  const hiddenDays =
    weeks === allWeeks ? 0 : (allWeeks - weeks) * DAYS_OF_A_WEEK - firstRow;
  const pitch = Math.max(
    leastPitch,
    Math.min(largestPitch, Math.floor(room / Math.max(weeks, fewestWeeks))),
  );
  const gap = Math.max(leastGap, Math.round(pitch * studioShares.matrixGap));
  return {
    cell: pitch - gap,
    gap,
    pitch,
    weeks,
    names,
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

export const LOUPE_RINGS = 2;

export function loupeRingOf(
  place: MatrixPlace,
  focus: MatrixPlace | null,
): number | undefined {
  if (focus === null) {
    return undefined;
  }
  const ring = Math.max(
    Math.abs(place.week - focus.week),
    Math.abs(place.row - focus.row),
  );
  return ring <= LOUPE_RINGS ? ring : undefined;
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
