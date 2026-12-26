import type { ElementSize } from "../../../ui";

export type StudioTodaySpan = "split" | "single";

export type ScoreArrangement = "beside" | "under";

export interface ScoreLayout {
  readonly arrangement: ScoreArrangement;
  readonly ring: number;
}

export interface ScoreLimits {
  readonly ringsLeast: number;
  readonly ringsMost: number;
  readonly pillarRowsWidth: number;
  readonly pillarRowsHeight: number;
  readonly columnGap: number;
  readonly sectionGap: number;
}

export const PHONE_STRIP_COLUMNS = 2;
export const SINGLE_STRIP_COLUMNS = 5;

export function studioTodaySpanAt(
  width: number,
  limits: { readonly atlasSplit: number },
): StudioTodaySpan {
  return width > 0 && width < limits.atlasSplit ? "single" : "split";
}

function ringWithin(least: number, most: number, ...rooms: number[]): number {
  return Math.max(least, Math.min(most, ...rooms));
}

export function scoreLayoutOf(
  { width, height }: ElementSize,
  limits: ScoreLimits,
  fills: boolean,
): ScoreLayout {
  if (width <= 0) {
    return { arrangement: "beside", ring: limits.ringsLeast };
  }
  const least = Math.min(limits.ringsLeast, width);
  const tall = fills && height > 0 ? height : Number.POSITIVE_INFINITY;
  const besideWidth = width - limits.pillarRowsWidth - limits.columnGap;
  const underHeight = tall - limits.pillarRowsHeight - limits.sectionGap;
  const under = ringWithin(least, limits.ringsMost, width, underHeight);
  if (besideWidth < limits.ringsLeast) {
    return { arrangement: "under", ring: under };
  }
  const beside = ringWithin(least, limits.ringsMost, besideWidth, tall);
  return beside >= under
    ? { arrangement: "beside", ring: beside }
    : { arrangement: "under", ring: under };
}

export function stripColumnsOf(
  span: StudioTodaySpan,
  onPhone: boolean,
  cells: number,
): number {
  if (onPhone) {
    return PHONE_STRIP_COLUMNS;
  }
  return span === "split" ? Math.max(1, cells) : SINGLE_STRIP_COLUMNS;
}
