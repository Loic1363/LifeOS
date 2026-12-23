export interface ColumnRoom {
  readonly width: number;
  readonly column: number;
  readonly gap: number;
}

export function wholeColumnsIn({ width, column, gap }: ColumnRoom): number {
  const pitch = column + gap;
  if (pitch <= 0 || column <= 0) {
    return 0;
  }
  return Math.max(0, Math.floor((Math.max(0, width) + gap) / pitch));
}

export function newestColumns<Column>(
  columns: readonly Column[],
  count: number,
): readonly Column[] {
  const kept = Math.min(columns.length, Math.max(1, Math.floor(count)));
  return columns.slice(columns.length - kept);
}
