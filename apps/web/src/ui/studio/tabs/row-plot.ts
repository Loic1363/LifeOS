import { createContext, useContext, useLayoutEffect } from "react";

export interface RowPlot {
  readonly cell: number;
  readonly gap: number;
  readonly rows: number;
}

export interface RowPlotSharing {
  readonly plot: RowPlot | null;
  readonly report: (plot: RowPlot) => void;
}

export const RowPlotContext = createContext<RowPlotSharing | null>(null);

export function rowPlotHeight({ cell, gap, rows }: RowPlot): number {
  return rows * cell + (rows - 1) * gap;
}

export function sameRowPlot(left: RowPlot | null, right: RowPlot): boolean {
  return (
    left !== null &&
    left.cell === right.cell &&
    left.gap === right.gap &&
    left.rows === right.rows
  );
}

export function useRowPlot(): RowPlot | null {
  return useContext(RowPlotContext)?.plot ?? null;
}

export function useReportRowPlot(plot: RowPlot | null): void {
  const sharing = useContext(RowPlotContext);
  const report = sharing?.report;
  const cell = plot?.cell;
  const gap = plot?.gap;
  const rows = plot?.rows;
  useLayoutEffect(() => {
    if (
      report !== undefined &&
      cell !== undefined &&
      gap !== undefined &&
      rows !== undefined
    ) {
      report({ cell, gap, rows });
    }
  }, [report, cell, gap, rows]);
}
