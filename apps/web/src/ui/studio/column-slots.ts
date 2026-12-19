export function slotCenters(
  count: number,
  width: number,
  gap: number,
): readonly number[] {
  const step = (width + gap) / Math.max(1, count);
  return Array.from(
    { length: count },
    (_, index) => (index + 0.5) * step - gap / 2,
  );
}

export function slotWidth(count: number, width: number, gap: number): number {
  return Math.max(0, (width + gap) / Math.max(1, count) - gap);
}

export function shareOf(value: number, highest: number): number {
  return highest <= 0 ? 0 : Math.min(1, Math.max(0, value) / highest);
}

export function labelsFit(
  labels: readonly string[],
  width: number,
  characterWidth: number,
): boolean {
  const longest = Math.max(0, ...labels.map((label) => label.length));
  return longest * characterWidth <= width;
}
