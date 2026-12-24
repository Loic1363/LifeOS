import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { rulesOf } from "../../../../test/css-rules";
import {
  fittedSquaresOf,
  rowPlotHeight,
  sameRowPlot,
  useReportRowPlot,
  type RowPlot,
} from "./row-plot";
import columnStyles from "./SquareColumns.module.css?raw";
import { SquareColumns, type SquareColumn } from "./SquareColumns";
import boardStyles from "./StudioBoard.module.css?raw";
import tabStyles from "./StudioTabs.module.css?raw";
import { BoardRow } from "./StudioBoard";

const MATRIX: RowPlot = { cell: 18, gap: 3, rows: 7 };
const FOOT = 56;

const COLUMNS: readonly SquareColumn[] = Array.from(
  { length: 6 },
  (_, index) => ({
    key: `week-${String(index)}`,
    title: `Week ${String(index)}`,
    label: `W${String(index)}`,
    valueLabel: String(70 + index),
    valueText: String(70 + index),
    value: 3 + index / 10,
    mark: "sleep-two",
  }),
);

function Matrix({ plot }: { plot: RowPlot }): ReactElement {
  useReportRowPlot(plot);
  return <figure />;
}

const columns = (rows: number, target?: number) => (
  <SquareColumns
    title="Score per week"
    summary="Six weeks."
    columns={COLUMNS}
    step={1}
    rows={rows}
    target={target}
    names="columns"
    emptyMessage="Not enough weeks"
  />
);

const plotOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-part="square-column"]')
    ?.parentElement ?? null;

describe("the plot of a row", () => {
  it("is the height of the 7 rows of the matrix", () => {
    expect(rowPlotHeight(MATRIX)).toBe(7 * 18 + 6 * 3);
    expect(sameRowPlot(null, MATRIX)).toBe(false);
    expect(sameRowPlot({ ...MATRIX }, MATRIX)).toBe(true);
    expect(sameRowPlot({ ...MATRIX, gap: 2 }, MATRIX)).toBe(false);
  });

  it("gives the columns that height less their two label lines, their squares sized from it with the gap of the matrix", () => {
    const hours = fittedSquaresOf(MATRIX, 9, 60, FOOT);
    const weeks = fittedSquaresOf(MATRIX, 5, 60, FOOT);

    expect(hours.gap).toBe(3);
    expect(hours.height).toBe(144 - 56);
    expect(9 * hours.cell + 8 * hours.gap).toBeCloseTo(88, 6);
    expect(5 * weeks.cell + 4 * weeks.gap).toBeCloseTo(88, 6);
    expect(weeks.cell).toBeLessThan(18);
  });

  it("never makes a square larger than those of the matrix", () => {
    expect(fittedSquaresOf(MATRIX, 2, 60, FOOT).cell).toBe(18);
    expect(fittedSquaresOf(MATRIX, 7, 60, 0).cell).toBe(18);
  });

  it("makes them smaller when the columns are too narrow", () => {
    expect(fittedSquaresOf(MATRIX, 5, 12, FOOT).cell).toBe(9);
  });
});

describe("a row with aligned plots", () => {
  it("gives the columns the height of the matrix, their squares from it, and the target from the bottom", () => {
    render(
      <BoardRow layout="thirds" alignPlots>
        <Matrix plot={MATRIX} />
        {columns(5, 4)}
      </BoardRow>,
    );
    const plot = plotOf();

    expect(document.querySelector('[data-part="board-row"]')).toHaveAttribute(
      "data-plots",
      "aligned",
    );
    expect(plot).toHaveAttribute("data-fitted", "true");
    expect(plot?.style.getPropertyValue("--plot-height")).toBe("88px");
    expect(plot?.style.getPropertyValue("--gap")).toBe("3px");
    expect(
      document
        .querySelector<HTMLElement>('[data-part="target-line"]')
        ?.style.getPropertyValue("--below"),
    ).toBe("4");
  });

  it("leaves the columns as they were in any other row", () => {
    render(
      <BoardRow layout="thirds">
        <Matrix plot={MATRIX} />
        {columns(5)}
      </BoardRow>,
    );

    expect(
      document.querySelector('[data-part="board-row"]'),
    ).not.toHaveAttribute("data-plots");
    expect(plotOf()).not.toHaveAttribute("data-fitted");
    expect(plotOf()?.style.getPropertyValue("--plot-height")).toBe("");
  });

  it("stretches its blocks, puts each plot at the bottom, and lets the panel and the board grow so the row sits at the bottom", () => {
    const board = rulesOf(boardStyles);
    expect(
      board.find(({ selector }) => selector === '.row[data-plots="aligned"]')
        ?.body,
    ).toContain("align-items: stretch");
    expect(
      board.find(
        ({ selector }) =>
          selector === '.row[data-plots="aligned"] > * > :last-child',
      )?.body,
    ).toContain("margin-top: auto");
    expect(
      board.find(
        ({ selector }) =>
          selector === '.board:has(> .row[data-plots="aligned"])',
      )?.body,
    ).toMatch(/flex: 1 0 auto;[\s\S]*align-content: space-between/);
    expect(
      rulesOf(tabStyles).find(
        ({ selector }) =>
          selector ===
          '.panel:has(> [data-part="board"] > [data-plots="aligned"])',
      )?.body,
    ).toContain("flex: 1 0 auto");
    const fitted = rulesOf(columnStyles).filter(({ selector }) =>
      selector.startsWith('.columns[data-fitted="true"]'),
    );
    expect(fitted.map(({ selector }) => selector)).toEqual([
      '.columns[data-fitted="true"]',
      '.columns[data-fitted="true"] .squares',
      '.columns[data-fitted="true"] .target',
    ]);
    expect(fitted[1]?.body).toContain("height: var(--plot-height)");
  });
});
