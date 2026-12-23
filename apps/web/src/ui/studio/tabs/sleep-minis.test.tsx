import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { studioTabsSizesPx } from "../../../style";
import type { NightStage } from "../night-clock";
import { KeyFigure, KeyFigures } from "./KeyFigure";
import { NightRanges, type NightRange } from "./NightRanges";
import {
  MiniMatrix,
  MiniRanges,
  MiniStacks,
  MiniStages,
  stageSpansOf,
  type MiniWeek,
} from "./SleepMinis";
import { SquareColumns, type SquareColumn } from "./SquareColumns";
import { StageColumns, type StageColumn } from "./StageColumns";

const STAGES: readonly NightStage[] = [
  { stage: "deep", seconds: 3600 },
  { stage: "rem", seconds: 1800 },
  { stage: "light", seconds: 5400 },
  { stage: "awake", seconds: 0 },
];

function roomOf(width: number): DOMRect {
  return {
    left: 0,
    right: width,
    width,
    top: 0,
    bottom: 46,
    height: 46,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
}

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the small chart of Last night", () => {
  it("lays the grouped stages one after the other, each on its own level", () => {
    expect(stageSpansOf(STAGES)).toEqual([
      { stage: "deep", from: 0, length: 1 / 3 },
      { stage: "rem", from: 1 / 3, length: 1 / 6 },
      { stage: "light", from: 0.5, length: 0.5 },
    ]);

    const { container } = render(<MiniStages stages={STAGES} />);
    const levels = [
      ...container.querySelectorAll('[data-part="mini-stages"] > *'),
    ];
    expect(
      levels.map((level) =>
        [...level.querySelectorAll<HTMLElement>("[data-stage]")].map(
          (span) => span.dataset["stage"],
        ),
      ),
    ).toEqual([[], ["rem"], ["light"], ["deep"]]);
    expect(stageSpansOf([])).toEqual([]);
  });
});

const WEEKS: readonly MiniWeek[] = Array.from({ length: 10 }, (_, week) => ({
  key: `week-${String(week)}`,
  days: Array.from({ length: 7 }, (_, day) => ({
    key: `day-${String(week)}-${String(day)}`,
    mark: week === 9 && day > 2 ? ("outside" as const) : ("sleep-two" as const),
    current: week === 9 && day === 2,
  })),
}));

describe("the small matrix of Duration", () => {
  it("shows only the newest whole weeks its room holds, today among them", () => {
    const pitch = studioTabsSizesPx.miniCell + studioTabsSizesPx.miniCellGap;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(4 * pitch - studioTabsSizesPx.miniCellGap + 0.5),
    );

    const { container } = render(<MiniMatrix weeks={WEEKS} />);
    const weeks = [
      ...container.querySelectorAll('[data-part="mini-matrix"] > *'),
    ];

    expect(weeks).toHaveLength(4);
    expect(container.querySelectorAll('[data-current="true"]')).toHaveLength(1);
    expect(
      weeks.at(-1)?.querySelectorAll('[data-outside="true"]'),
    ).toHaveLength(4);
  });

  it("gives way when not one week fits", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(studioTabsSizesPx.miniCell - 1),
    );

    const { container } = render(<MiniMatrix weeks={WEEKS} />);

    expect(
      container.querySelectorAll('[data-part="mini-matrix"] > *'),
    ).toHaveLength(0);
  });
});

describe("the small stacks of Stages", () => {
  it("shows the newest whole nights, each split into its stages", () => {
    const pitch = studioTabsSizesPx.miniStack + studioTabsSizesPx.miniStackGap;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(3 * pitch),
    );
    const nights = Array.from({ length: 8 }, (_, index) => ({
      key: `night-${String(index)}`,
      stages: index === 7 ? [] : STAGES,
    }));

    const { container } = render(<MiniStacks nights={nights} />);
    const stacks = [
      ...container.querySelectorAll<HTMLElement>(
        '[data-part="mini-stacks"] > *',
      ),
    ];

    expect(stacks).toHaveLength(3);
    expect(stacks.at(-1)?.dataset["empty"]).toBe("true");
    expect(
      [...(stacks[0]?.querySelectorAll<HTMLElement>("[data-stage]") ?? [])].map(
        (piece) => piece.dataset["stage"],
      ),
    ).toEqual(["light", "rem", "deep"]);
  });
});

describe("the small ranges of Schedule", () => {
  it("places each night on the clock, late ones apart", () => {
    const { container } = render(
      <MiniRanges
        scale={{ from: -120, to: 480 }}
        nights={[
          { key: "a", span: { from: 60, to: 420 }, late: true },
          { key: "b", span: null, late: false },
          { key: "c", span: { from: -60, to: 360 }, late: false },
        ]}
      />,
    );
    const ranges = [...container.querySelectorAll<HTMLElement>("[data-late]")];

    expect(ranges.map((range) => range.dataset["late"])).toEqual([
      "true",
      "false",
    ]);
    expect(ranges[0]?.style.getPropertyValue("--from")).toBe("30%");
    expect(ranges[1]?.style.getPropertyValue("--length")).toBe("70%");
  });
});

const COLUMNS: readonly StageColumn[] = ["16", "17", "18"].map((day) => ({
  key: `2026-11-${day}`,
  title: `${day} Nov`,
  label: day,
  share: "33%",
  stages: STAGES,
  valueText: `7 h · deep 1 h`,
  current: day === "18",
}));

describe("the stage columns", () => {
  it("stack the stages of each night with its share of deep sleep, read with the keyboard", () => {
    render(
      <StageColumns
        title="Stages"
        summary="Three nights"
        columns={COLUMNS}
        emptyMessage="Not enough"
      />,
    );

    expect(
      partsNamed("stage-column").map((column) => column.textContent),
    ).toEqual(["33%16", "33%17", "33%18"]);
    const reader = screen.getByRole("slider", { name: "Stages, bar by bar" });
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });
    expect(reader).toHaveAttribute("aria-valuetext", "16 Nov: 7 h · deep 1 h");
  });
});

const RANGES: readonly NightRange[] = [
  {
    key: "b",
    name: "Last night",
    title: "Wed 18 Nov",
    span: { from: 30, to: 400 },
    late: true,
    valueText: "00:30 to 06:40 · late",
    current: true,
  },
  {
    key: "a",
    name: "Tue 17 Nov",
    title: "Tue 17 Nov",
    span: null,
    late: false,
    valueText: "Times not recorded",
    current: false,
  },
];

describe("the night ranges", () => {
  it("draw a row a night, late ones apart, and read each with the keyboard", () => {
    render(
      <NightRanges
        title="Bed to wake"
        summary="Two nights"
        nights={RANGES}
        withoutSpan="Times not recorded"
      />,
    );

    expect(partsNamed("night-range").map((row) => row.textContent)).toEqual([
      "Last night",
      "Tue 17 NovTimes not recorded",
    ]);
    const reader = screen.getByRole("slider", {
      name: "Bed to wake, day by day",
    });
    fireEvent.focus(reader);
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Wed 18 Nov: 00:30 to 06:40 · late",
    );
  });
});

describe("the box of a figure", () => {
  it("opens on focus and on the pointer, and keeps its text for screen readers", () => {
    render(
      <KeyFigures>
        <KeyFigure
          label="Light"
          value="4 h"
          box={{
            lead: "Last 30 nights",
            value: "Longest 4 h 40 min, Tue 17 Nov",
            detail: "Shortest 3 h, Mon 2 Nov",
          }}
        />
      </KeyFigures>,
    );
    const boxed = partsNamed("figure-box")[0] ?? document.body;

    expect(boxed).toHaveAttribute("tabindex", "0");
    expect(boxed).toHaveAccessibleDescription(
      "Last 30 nights · Longest 4 h 40 min, Tue 17 Nov · Shortest 3 h, Mon 2 Nov",
    );
    fireEvent.focus(boxed);
    expect(
      screen.getByText("Shortest 3 h, Mon 2 Nov", {
        selector: "span:not([id])",
      }),
    ).toBeInTheDocument();
    fireEvent.blur(boxed);
    fireEvent.mouseEnter(boxed);
    expect(
      within(document.body).getAllByText("Longest 4 h 40 min, Tue 17 Nov"),
    ).toHaveLength(1);
  });
});

const NIGHT_COLUMNS: readonly SquareColumn[] = ["a", "b"].map((key, index) => ({
  key,
  label: key,
  title: `Night ${key}`,
  value: index + 1,
  valueLabel: String(index + 1),
  valueText: `${String(index + 1)} units`,
  mark: "sleep-four",
}));

describe("square columns of nights", () => {
  it("can draw dots and read night by night", () => {
    const { container } = render(
      <SquareColumns
        title="Deep sleep per night"
        summary="Two nights"
        columns={NIGHT_COLUMNS}
        step={1}
        rows={3}
        names="columns"
        shape="dot"
        by="night"
        emptyMessage="Not enough"
      />,
    );

    expect(container.querySelector('[data-shape="dot"]')).not.toBeNull();
    expect(
      screen.getByRole("slider", { name: "Deep sleep per night, day by day" }),
    ).toBeInTheDocument();
  });
});
