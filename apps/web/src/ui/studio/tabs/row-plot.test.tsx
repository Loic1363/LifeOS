import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { rulesOf } from "../../../../test/css-rules";
import { BarList, type ListBar } from "./BarList";
import {
  rowPlotHeight,
  sameRowPlot,
  useReportRowPlot,
  type RowPlot,
} from "./row-plot";
import { RoundedBars, type RoundedBar } from "./RoundedBars";
import boardStyles from "./StudioBoard.module.css?raw";
import tabStyles from "./StudioTabs.module.css?raw";
import { BoardRow } from "./StudioBoard";

const MATRIX: RowPlot = { cell: 18, gap: 3, rows: 7 };

const BARS: readonly RoundedBar[] = Array.from({ length: 14 }, (_, index) => ({
  key: `night-${String(index)}`,
  title: `Night ${String(index)}`,
  value: 7 + index / 10,
  mark: "sleep-two",
  valueLabel: String(7 + index / 10),
  label: String(index + 1),
  strong: index === 13,
  valueText: `${String(7 + index / 10)} h`,
  detail: "score 70",
}));

const WEEKS: readonly ListBar[] = Array.from({ length: 6 }, (_, index) => ({
  key: `week-${String(index)}`,
  label: `W${String(index)}`,
  value: 70 + index,
  valueLabel: String(70 + index),
  current: index === 5,
  title: `W${String(index)}`,
  valueText: `avg score ${String(70 + index)}`,
}));

function Matrix({ plot }: { plot: RowPlot }): ReactElement {
  useReportRowPlot(plot);
  return <figure />;
}

const charts = (
  <>
    <RoundedBars
      title="Hours and score per night"
      summary="Fourteen nights."
      bars={BARS}
      scaleTop={10}
      goal={{ value: 8, label: "8 h" }}
      replayKey="night"
      emptyMessage="Not enough nights"
    />
    <BarList
      title="Score per week"
      summary="Six weeks."
      rows={WEEKS}
      scaleTop={100}
      replayKey="night"
      emptyMessage="Not enough weeks"
    />
  </>
);

const partOf = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`);

describe("the plot of a row", () => {
  it("is the height of the 7 rows of the matrix", () => {
    expect(rowPlotHeight(MATRIX)).toBe(7 * 18 + 6 * 3);
    expect(sameRowPlot(null, MATRIX)).toBe(false);
    expect(sameRowPlot({ ...MATRIX }, MATRIX)).toBe(true);
    expect(sameRowPlot({ ...MATRIX, gap: 2 }, MATRIX)).toBe(false);
  });
});

describe("a row with aligned plots", () => {
  it("gives the bars the height of the matrix less their two label lines, and spreads the week list over the whole height", () => {
    render(
      <BoardRow layout="thirds" alignPlots>
        <Matrix plot={MATRIX} />
        {charts}
      </BoardRow>,
    );

    expect(document.querySelector('[data-part="board-row"]')).toHaveAttribute(
      "data-plots",
      "aligned",
    );
    expect(
      partOf("rounded-bars")?.style.getPropertyValue("--plot-height"),
    ).toBe("104px");
    expect(partOf("bar-list")?.style.getPropertyValue("--list-height")).toBe(
      "144px",
    );
  });

  it("gives them their own heights in any other row", () => {
    render(
      <BoardRow layout="thirds">
        <Matrix plot={MATRIX} />
        {charts}
      </BoardRow>,
    );

    expect(
      document.querySelector('[data-part="board-row"]'),
    ).not.toHaveAttribute("data-plots");
    expect(
      partOf("rounded-bars")?.style.getPropertyValue("--plot-height"),
    ).toBe("120px");
    expect(partOf("bar-list")?.style.getPropertyValue("--list-height")).toBe(
      "168px",
    );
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
      board.find(({ selector }) => selector === '.row[data-plots="packed"]')
        ?.body,
    ).toContain("align-items: stretch");
    expect(
      board.find(
        ({ selector }) =>
          selector === '.board:has(> .row[data-plots="packed"])',
      ),
    ).toBeUndefined();
    expect(
      rulesOf(tabStyles).find(
        ({ selector }) =>
          selector ===
          '.panel:has(> [data-part="board"] > [data-plots="aligned"])',
      )?.body,
    ).toContain("flex: 1 0 auto");
  });
});
