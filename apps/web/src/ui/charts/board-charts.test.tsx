import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BoardChart } from "./BoardChart";
import { boardModel, seriesRowModel, type RowSeries } from "./board-model";
import { createDayCursor } from "./day-cursor";
import { SeriesRow } from "./SeriesRow";

const DAYS = Array.from(
  { length: 10 },
  (_, day) => new Date(2026, 11, day + 1),
);

function series(
  values: readonly (number | null)[],
  changes: Partial<RowSeries> = {},
): RowSeries {
  return {
    key: "steps",
    label: "Steps",
    area: "activity",
    pattern: "solid",
    values,
    averages: null,
    fromZero: true,
    formatValue: (value) => `${String(value)} steps`,
    formatTick: String,
    ...changes,
  };
}

const STEPS = series([0, 1000, 2000, null, 4000, null, null, 7000, 8000, 9000]);
const SLEEP = series([70, 71, 72, 73, 74, 75, 76, 77, 78, 79], {
  key: "sleep",
  label: "Sleep score",
  area: "sleep",
  pattern: "dashed",
  fromZero: false,
  formatValue: String,
});

function rowOf(row: RowSeries, dated = false) {
  const model = seriesRowModel({ series: row, days: DAYS, width: 640, dated });
  if (model === null) {
    throw new Error("The row has nothing to draw");
  }
  return model;
}

describe("boardModel", () => {
  it("breaks a line at every missing day, and marks a day alone", () => {
    const model = boardModel({
      series: [STEPS],
      days: DAYS,
      width: 640,
      height: 480,
    });

    expect(model?.lines[0]?.paths).toHaveLength(2);
    expect(model?.lines[0]?.dots).toHaveLength(1);
    expect(model?.lines[0]?.heights[3]).toBeNull();
  });

  it("shares its days with the rows", () => {
    const board = boardModel({
      series: [STEPS, SLEEP],
      days: DAYS,
      width: 640,
      height: 480,
    });

    expect(rowOf(STEPS).positions).toEqual(board?.positions);
    expect(rowOf(SLEEP, true).positions).toEqual(board?.positions);
  });
});

describe("seriesRowModel", () => {
  it("runs from zero for an amount, from its lowest value for a measure", () => {
    const steps = rowOf(STEPS);
    const sleep = rowOf(SLEEP);

    expect(steps.valueTicks).toEqual([
      { value: 9000, y: steps.box.top },
      { value: 0, y: steps.box.bottom },
    ]);
    expect(sleep.valueTicks.map(({ value }) => value)).toEqual([79, 70]);
  });

  it("puts a series that never changes in the middle, with one value", () => {
    const { box, valueTicks, line } = rowOf(
      series(
        DAYS.map(() => 60),
        { fromZero: false },
      ),
    );

    expect(valueTicks).toEqual([{ value: 60, y: box.top + box.height / 2 }]);
    expect(line.heights[0]).toBe(box.top + box.height / 2);
  });

  it("keeps an amount that stays at zero on the baseline", () => {
    const { box, valueTicks } = rowOf(series(DAYS.map(() => 0)));

    expect(valueTicks).toEqual([{ value: 0, y: box.bottom }]);
  });

  it("names each date once over a few days", () => {
    const { timeTicks } =
      seriesRowModel({
        series: series([1, 2, 3, 4]),
        days: DAYS.slice(0, 4),
        width: 1600,
        dated: true,
      }) ?? rowOf(STEPS);

    expect(timeTicks.map(({ label }) => label)).toEqual([
      "1 Dec",
      "2 Dec",
      "3 Dec",
      "4 Dec",
    ]);
  });

  it("has dates only when asked, and nothing without a value", () => {
    expect(rowOf(STEPS).timeTicks).toEqual([]);
    expect(rowOf(STEPS, true).timeTicks.length).toBeGreaterThan(1);
    expect(
      seriesRowModel({
        series: series(DAYS.map(() => null)),
        days: DAYS,
        width: 640,
        dated: false,
      }),
    ).toBeNull();
  });
});

describe("createDayCursor", () => {
  it("tells its listeners about a new day only", () => {
    const cursor = createDayCursor();
    const heard: (number | null)[] = [];
    const leave = cursor.subscribe(() => heard.push(cursor.current()));
    cursor.point(3);
    cursor.point(3);
    cursor.point(null);
    leave();
    cursor.point(5);

    expect(heard).toEqual([3, null]);
  });
});

describe("the board and its rows", () => {
  function renderBoard(brought: string | null = null, many = 0) {
    const cursor = createDayCursor();
    const others = Array.from({ length: many }, (_, index) =>
      series([1, 2, 3], { key: `other-${String(index)}` }),
    );
    const view = render(
      <>
        <BoardChart
          title="All series"
          summary="Ten days."
          emptyMessage="Nothing"
          series={[STEPS, SLEEP, ...others]}
          days={DAYS}
          cursor={cursor}
          brought={brought}
          span="regular"
        />
        <SeriesRow
          series={STEPS}
          range="0 to 9,000 steps"
          emptyMessage="No value"
          days={DAYS}
          cursor={cursor}
          dated
        />
      </>,
    );
    return { ...view, cursor };
  }

  const reader = (): HTMLElement =>
    screen.getByRole("slider", { name: "All series, day by day" });

  it("draws the line brought forward last and dims the others", () => {
    const { container } = renderBoard("steps");
    const lines = container.querySelector('[data-part="lines"]');

    expect(lines).toHaveAttribute("data-dimming", "true");
    expect(
      [...(lines?.querySelectorAll("[data-series]") ?? [])].map((line) => [
        line.getAttribute("data-series"),
        line.getAttribute("data-brought"),
      ]),
    ).toEqual([
      ["sleep", "false"],
      ["steps", "true"],
    ]);
  });

  it("dims nothing for a series that is not on the chart, and thins many lines", () => {
    const { container } = renderBoard("mood", 7);
    const lines = container.querySelector('[data-part="lines"]');

    expect(lines).toHaveAttribute("data-dimming", "false");
    expect(lines).toHaveAttribute("data-dense", "true");
  });

  it("reads every visible series with the keyboard, on the same day everywhere", () => {
    const { container } = renderBoard();
    expect(screen.getByText("0 to 9,000 steps")).toBeInTheDocument();
    fireEvent.focus(reader());
    fireEvent.keyDown(reader(), { key: "Home" });
    fireEvent.keyDown(reader(), { key: "ArrowRight" });

    expect(reader()).toHaveAttribute(
      "aria-valuetext",
      "Wed 2 Dec 2026: Steps 1000 steps; Sleep score 71",
    );
    const lines = [...container.querySelectorAll('[data-part="day-line"]')];
    expect(lines).toHaveLength(2);
    expect(new Set(lines.map((line) => line.getAttribute("x1"))).size).toBe(1);
    expect(
      container.querySelector('[data-part="day-value"]'),
    ).toHaveTextContent("1000 steps");
    fireEvent.blur(reader());
    expect(container.querySelector('[data-part="day-line"]')).toBeNull();
  });

  it("follows the pointer of a row, and says when a day has no value", () => {
    const { container, cursor } = renderBoard();
    const surface = container.querySelector('[data-part="surface"]');
    if (surface === null) {
      throw new Error("The row has no surface");
    }
    fireEvent.pointerMove(surface, { clientX: 0 });

    expect(cursor.current()).toBe(0);
    act(() => {
      cursor.point(3);
    });
    const panel = container.querySelector('[data-part="panel"]');
    expect(panel).toHaveTextContent("Fri 4 Dec 2026");
    expect(panel).toHaveTextContent("StepsNo value");
    expect(panel).toHaveAttribute("data-side", "right");
    act(() => {
      cursor.point(8);
    });
    expect(container.querySelector('[data-part="panel"]')).toHaveAttribute(
      "data-side",
      "left",
    );
    fireEvent.pointerLeave(surface);
    expect(cursor.current()).toBeNull();
  });
});
