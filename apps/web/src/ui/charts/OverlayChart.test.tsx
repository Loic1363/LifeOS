import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OverlayChart } from "./OverlayChart";
import {
  LONGEST_JOINED_GAP_DAYS,
  overlayExtent,
  overlayModel,
  type OverlaySeries,
} from "./overlay-model";

const DAYS = Array.from(
  { length: 10 },
  (_, day) => new Date(2026, 11, day + 1),
);

function series(
  values: readonly (number | null)[],
  changes: Partial<OverlaySeries> = {},
): OverlaySeries {
  return {
    key: "steps",
    label: "Steps",
    area: "activity",
    pattern: "solid",
    values,
    averages: null,
    formatValue: (value) => `${String(value)} steps`,
    ...changes,
  };
}

const SLEEP = series([70, 71, 72, 73, 74, 75, 76, 77, 78, 79], {
  key: "sleep",
  label: "Sleep score",
  area: "sleep",
  formatValue: String,
});
const STEPS = series([0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, null]);

function modelOf(...all: readonly OverlaySeries[]) {
  const model = overlayModel({ series: all, days: DAYS, width: 640 });
  if (model === null) {
    throw new Error("The overlay has nothing to draw");
  }
  return model;
}

describe("overlayModel", () => {
  it("draws each series from its own lowest to its own highest value", () => {
    const { box, lines } = modelOf(STEPS, SLEEP);

    expect(lines[0]?.heights[0]).toBe(box.bottom);
    expect(lines[0]?.heights[8]).toBe(box.top);
    expect(lines[0]?.heights[9]).toBeNull();
    expect(lines[1]?.heights[0]).toBe(box.bottom);
    expect(lines[1]?.heights[9]).toBe(box.top);
  });

  it("puts a series that never changes in the middle", () => {
    const { box, lines } = modelOf(series(DAYS.map(() => 5)));

    expect(lines[0]?.heights[4]).toBe(box.top + box.height / 2);
  });

  it("joins a line over three missing days at most", () => {
    const withGap = (missing: number) =>
      modelOf(
        series(
          DAYS.map((_, day) => (day > 2 && day <= 2 + missing ? null : day)),
        ),
      ).lines[0];

    expect(LONGEST_JOINED_GAP_DAYS).toBe(3);
    expect(withGap(3)?.paths).toHaveLength(1);
    expect(withGap(4)?.paths).toHaveLength(2);
  });

  it("marks a day alone with a dot", () => {
    const [line] = modelOf(
      series([1, null, null, null, null, null, 3, 4, 5, 6]),
    ).lines;

    expect(line?.dots).toHaveLength(1);
    expect(line?.paths).toHaveLength(1);
  });

  it("draws the averages when there are some, and gives their ends", () => {
    const smoothed = { ...STEPS, averages: DAYS.map((_, day) => 100 + day) };

    expect(overlayExtent(smoothed)).toEqual({ lowest: 100, highest: 109 });
    expect(modelOf(smoothed).lines[0]?.heights[9]).not.toBeNull();
    expect(overlayExtent(series([null, null]))).toBeNull();
  });

  it("has nothing to draw without a value or a day", () => {
    const empty = series(DAYS.map(() => null));

    expect(
      overlayModel({ series: [empty], days: DAYS, width: 640 }),
    ).toBeNull();
    expect(overlayModel({ series: [STEPS], days: [], width: 640 })).toBeNull();
  });
});

describe("OverlayChart", () => {
  function renderChart(...all: readonly OverlaySeries[]) {
    return render(
      <OverlayChart
        title="Series together"
        summary="Ten days."
        emptyMessage="No value for these series"
        series={all}
        days={DAYS}
      />,
    );
  }

  it("draws one line per series in the colour of its area, with its pattern", () => {
    const { container } = renderChart(STEPS, {
      ...SLEEP,
      pattern: "dashed",
    });

    expect(
      [...container.querySelectorAll('[data-part="series"]')].map((line) => [
        line.getAttribute("data-area"),
        line.getAttribute("data-pattern"),
      ]),
    ).toEqual([
      ["activity", "solid"],
      ["sleep", "dashed"],
    ]);
  });

  it("reads the real value of the day and the average, with units", () => {
    renderChart({ ...STEPS, averages: DAYS.map(() => 4200) }, SLEEP);
    const reader = screen.getByRole("slider", {
      name: "Series together, day by day",
    });
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });

    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Tue 1 Dec 2026: Steps 0 steps, 7-day average 4200 steps; Sleep score 70",
    );
    expect(screen.getByText("That day")).toBeInTheDocument();
    expect(screen.getByText("4200 steps")).toBeInTheDocument();
    fireEvent.keyDown(reader, { key: "End" });
    expect(screen.getByText("No value")).toBeInTheDocument();
    fireEvent.blur(reader);
    expect(screen.queryByText("That day")).toBeNull();
  });

  it("reads the day under the pointer, without an average at daily values", () => {
    const { container } = renderChart(STEPS, SLEEP);
    const reader = screen.getByRole("slider");
    fireEvent.pointerMove(reader, { clientX: 0 });

    expect(screen.getByText("Tue 1 Dec 2026")).toBeInTheDocument();
    expect(screen.getByText("0 steps")).toBeInTheDocument();
    expect(screen.queryByText("7-day average")).toBeNull();
    expect(container.querySelectorAll('[data-part="point"]')).toHaveLength(2);
    fireEvent.pointerLeave(reader);
    expect(container.querySelectorAll('[data-part="point"]')).toHaveLength(0);
  });

  it("says that there is nothing to draw", () => {
    renderChart(series(DAYS.map(() => null)));

    expect(screen.getByText("No value for these series")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
