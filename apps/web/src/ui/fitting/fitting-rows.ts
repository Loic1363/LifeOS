export const SUBPIXEL_TOLERANCE = 0.5;

export function fittingRowCount(
  limit: number,
  rowBottoms: readonly number[],
): number {
  const firstOverflowing = rowBottoms.findIndex(
    (bottom) => bottom > limit + SUBPIXEL_TOLERANCE,
  );
  return firstOverflowing === -1 ? rowBottoms.length : firstOverflowing;
}

export function contentBottom(region: HTMLElement): number {
  const { paddingBottom, borderBottomWidth } = getComputedStyle(region);
  return (
    region.getBoundingClientRect().bottom -
    (Number.parseFloat(paddingBottom) || 0) -
    (Number.parseFloat(borderBottomWidth) || 0)
  );
}
