import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../../test/css-rules";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import markStyles from "../chart-marks.module.css?raw";
import counterStyles from "./CounterFigure.module.css?raw";
import { CounterFigure } from "./CounterFigure";
import {
  areaPathOf,
  linePathOf,
  paddedScaleOf,
  pathLengthOf,
  plotPointsOf,
  type LinePoint,
} from "./day-line-model";
import lineStyles from "./DayLine.module.css?raw";
import { DayLine } from "./DayLine";
import {
  rangeSharesOf,
  stackSharesOf,
  type LevelStack,
  type ListedRun,
  type RangeColumn,
} from "./garmin-chart-models";
import figureStyles from "./KeyFigure.module.css?raw";
import { KeyFigure, KeyFigures } from "./KeyFigure";
import stackStyles from "./LevelStacks.module.css?raw";
import { LevelStacks } from "./LevelStacks";
import { MiniBars, miniBarShapeOf } from "./MiniBars";
import { PointsMeter } from "./PointsMeter";
import rangeStyles from "./RangeColumns.module.css?raw";
import { RangeColumns } from "./RangeColumns";
import runStyles from "./RunList.module.css?raw";
import { RunList } from "./RunList";
import { SquareBar, squareSharesOf } from "./SquareBar";

const MOTION = "(prefers-reduced-motion: no-preference)";
const INFO = { label: "About", text: "Explained" };

function movingRules(css: string): readonly CssRule[] {
  return rulesOf(css).filter(({ body }) =>
    /(^|;)\s*(transition|animation)\b/.test(body),
  );
}

const parts = (name: string): readonly Element[] => [
  ...document.querySelectorAll(`[data-part="${name}"]`),
];

let calls: Element[] = [];
let original: PropertyDescriptor | undefined;

beforeEach(() => {
  calls = [];
  original = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    writable: true,
    value: function animate(this: Element): Animation {
      calls.push(this);
      return { cancel: () => undefined } as unknown as Animation;
    },
  });
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

afterEach(() => {
  if (original === undefined) {
    Reflect.deleteProperty(Element.prototype, "animate");
  } else {
    Object.defineProperty(Element.prototype, "animate", original);
  }
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

const point = (
  index: number,
  value: number | null,
  average: number | null = value,
): LinePoint => ({
  key: `day-${String(index)}`,
  title: `Day ${String(index)}`,
  value,
  average,
  valueText: value === null ? "No value" : `${String(value)} steps`,
  label: index % 2 === 0 ? String(index + 1) : undefined,
});

const POINTS: readonly LinePoint[] = [
  point(0, 4000),
  point(1, 6000),
  point(2, null, 5000),
  point(3, 9000),
  point(4, 8000),
];

const SCALE = paddedScaleOf([4000, 9000], 2000, (value) => String(value), 0);

const STACKS: readonly LevelStack[] = [
  {
    key: "w1",
    label: "W50",
    title: "W50",
    counts: [3, 2, 1, 1],
    valueText: "Rest 3 · Low 2 · Medium 1 · High 1",
    progress: false,
  },
  {
    key: "w2",
    label: "W51",
    title: "W51",
    counts: [2, 3, 0, 0],
    valueText: "Rest 2 · Low 3 · Medium 0 · High 0",
    progress: true,
  },
];

const LEVELS = [
  { key: "rest", mark: "area-four", name: "Rest" },
  { key: "low", mark: "area-three", name: "Low" },
  { key: "medium", mark: "area-two", name: "Medium" },
  { key: "high", mark: "area-one", name: "High" },
] as const;

const COLUMNS: readonly RangeColumn[] = [
  {
    key: "a",
    title: "Day A",
    low: 20,
    high: 80,
    mark: "area-two",
    valueText: "Low 20 · high 80",
    label: "1",
  },
  {
    key: "b",
    title: "Day B",
    low: null,
    high: null,
    mark: "area-two",
    valueText: "No Body Battery",
  },
  {
    key: "c",
    title: "Day C",
    low: 30,
    high: 95,
    mark: "area-four",
    valueText: "Low 30 · high 95",
  },
];

const RUNS: readonly ListedRun[] = [
  {
    key: "1",
    dateText: "Sat 26 Dec",
    share: 1,
    distanceText: "10.2 km",
    paceText: "5:20 /km",
    heartRateText: "150 bpm",
    strong: true,
    title: "Sat 26 Dec · 10.2 km",
  },
  {
    key: "2",
    dateText: "Wed 23 Dec",
    share: 0.5,
    distanceText: "5.1 km",
    paceText: "5:40 /km",
    heartRateText: "–",
    strong: false,
    title: "Wed 23 Dec · 5.1 km",
  },
];

describe("the line of a day", () => {
  it("breaks the line where a day is missing and closes the area on the baseline", () => {
    const plot = { width: 100, height: 50, inset: 0 };
    const points = plotPointsOf(
      [0, 10, null, 10],
      { low: 0, high: 10, ticks: [] },
      plot,
    );

    expect(linePathOf(points)).toBe("M0 50 L33.3 0 M100 0");
    expect(areaPathOf(points, 50)).toBe("M0 50 L33.3 0 L33.3 50 L0 50 Z");
    expect(pathLengthOf(points)).toBeCloseTo(Math.hypot(33.33, 50), 0);
  });

  it("pads its scale to whole steps, from zero when asked", () => {
    expect(SCALE.low).toBe(0);
    expect(SCALE.high).toBe(10000);
    expect(SCALE.ticks.map(({ value }) => value)).toEqual([0, 6000, 10000]);
    const resting = paddedScaleOf([52, 58], 5, String);
    expect([resting.low, resting.high]).toEqual([45, 65]);
  });

  it("draws the line, its dashed average and the latest day", () => {
    render(
      <DayLine
        title="Steps per day"
        summary="Five days"
        points={POINTS}
        scale={SCALE}
        replayKey="a"
        emptyMessage="No steps"
        empty={false}
        info={INFO}
        filled
      />,
    );

    expect(parts("line-path")).toHaveLength(1);
    expect(parts("line-average")).toHaveLength(1);
    expect(parts("line-area")).toHaveLength(1);
    expect(parts("line-latest")).toHaveLength(1);
    expect(parts("line-label").map((label) => label.textContent)).toEqual([
      "1",
      "3",
      "5",
    ]);
    expect(document.querySelector("[aria-valuetext]")).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("8000 steps"),
    );
  });

  it("shows the box of the day pointed at and dims the rest", () => {
    render(
      <DayLine
        title="Steps per day"
        summary="Five days"
        points={POINTS}
        scale={SCALE}
        replayKey="a"
        emptyMessage="No steps"
        empty={false}
      />,
    );
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "ArrowLeft" });

    expect(document.querySelector('[data-pointing="true"]')).not.toBeNull();
    expect(screen.getAllByText(/^\d+ steps$/).length).toBeGreaterThan(0);
    expect(parts("line-active")).toHaveLength(1);
  });

  it("says so in one line without data", () => {
    render(
      <DayLine
        title="Steps per day"
        summary="None"
        points={[]}
        scale={SCALE}
        replayKey="a"
        emptyMessage="No steps in these 30 days"
        empty
      />,
    );
    expect(screen.getByText("No steps in these 30 days")).toBeInTheDocument();
    expect(parts("day-line")).toHaveLength(0);
  });

  it("draws, fades and pops only without reduced motion", () => {
    render(
      <DayLine
        title="Steps"
        summary="Five days"
        points={POINTS}
        scale={SCALE}
        replayKey="a"
        emptyMessage="No steps"
        empty={false}
        filled
      />,
    );
    expect(calls.length).toBe(4);

    calls = [];
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    render(
      <DayLine
        title="Steps"
        summary="Five days"
        points={POINTS}
        scale={SCALE}
        replayKey="b"
        emptyMessage="No steps"
        empty={false}
        filled
      />,
    );
    expect(calls).toEqual([]);
  });
});

describe("the stacks of levels", () => {
  it("shares each count of a week on a scale of 7 days", () => {
    expect(stackSharesOf([3, 2, 0, 9], 7)).toEqual([3 / 7, 2 / 7, 0, 1]);
    expect(stackSharesOf([1], 0)).toEqual([0]);
  });

  it("draws one segment a level present, the current week outlined, and the box of a week", () => {
    render(
      <LevelStacks
        title="Days per level"
        summary="2 weeks"
        stacks={STACKS}
        levels={LEVELS}
        scaleTop={7}
        replayKey="a"
        emptyMessage="No stress"
        empty={false}
        info={INFO}
      />,
    );

    expect(parts("stack-segment")).toHaveLength(6);
    expect(parts("stack-segment")[0]).toHaveAttribute("data-mark", "area-four");
    expect(parts("level-stack")[1]).toHaveAttribute("data-progress", "true");
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "ArrowLeft" });
    expect(
      screen.getAllByText("Rest 3 · Low 2 · Medium 1 · High 1").length,
    ).toBeGreaterThan(0);
  });

  it("grows only without reduced motion", () => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    render(
      <LevelStacks
        title="Days per level"
        summary="2 weeks"
        stacks={STACKS}
        levels={LEVELS}
        scaleTop={7}
        replayKey="a"
        emptyMessage="No stress"
        empty={false}
      />,
    );
    expect(calls).toEqual([]);
  });
});

describe("the ranges of a day", () => {
  it("places a range from its low to its high on its scale", () => {
    expect(rangeSharesOf(20, 80, { low: 0, high: 100 })).toEqual({
      bottom: 0.2,
      size: 0.6000000000000001,
    });
    expect(rangeSharesOf(90, 30, { low: 0, high: 100 }).bottom).toBe(0.3);
    expect(rangeSharesOf(-5, 120, { low: 0, high: 100 })).toEqual({
      bottom: 0,
      size: 1,
    });
  });

  it("draws a range a recorded day, the strong ones in their mark", () => {
    render(
      <RangeColumns
        title="Low and high"
        summary="3 days"
        columns={COLUMNS}
        scale={{ low: 0, high: 100 }}
        ticks={[
          { value: 0, label: "0" },
          { value: 100, label: "100" },
        ]}
        replayKey="a"
        emptyMessage="None"
        empty={false}
      />,
    );

    expect(parts("range-column")).toHaveLength(2);
    expect(parts("range-column")[1]).toHaveAttribute("data-mark", "area-four");
    expect(parts("range-tick")).toHaveLength(2);
  });
});

describe("the latest runs", () => {
  it("lists each run with its bar, distance, pace and heart rate, the latest strong", () => {
    render(
      <RunList
        title="Latest runs"
        runs={RUNS}
        emptyMessage="No run"
        info={INFO}
      />,
    );

    const runs = parts("listed-run");
    expect(runs).toHaveLength(2);
    expect(runs[0]).toHaveAttribute("data-strong", "true");
    expect(
      parts("run-bar").map((bar) => bar.getAttribute("data-mark")),
    ).toEqual(["area-four", "area-two"]);
    expect(runs[0]).toHaveAttribute("aria-label", "Sat 26 Dec · 10.2 km");
  });

  it("says so without a run", () => {
    render(
      <RunList
        title="Latest runs"
        runs={[]}
        emptyMessage="No run in 12 months"
      />,
    );
    expect(screen.getByText("No run in 12 months")).toBeInTheDocument();
  });
});

describe("figures with a better or a worse value", () => {
  it("tones the lead of a counter line", () => {
    render(
      <CounterFigure
        title="Today"
        slots={[{ value: "8,412", unit: "steps" }]}
        toned={{ lead: "+1,204", tone: "better", rest: "vs 30-day average" }}
      />,
    );
    expect(screen.getByText("+1,204")).toHaveAttribute("data-tone", "better");
    expect(counterStyles).toMatch(
      /\.toned\[data-tone="better"\]\s*\{\s*color: var\(--studio-color-green\)/,
    );
    expect(counterStyles).toMatch(
      /\.toned\[data-tone="worse"\]\s*\{\s*color: var\(--studio-color-worse\)/,
    );
  });

  it("tones the value of a key figure, and lets figures rise", () => {
    render(
      <KeyFigures rising>
        <KeyFigure label="Trend" value="−2" unit="bpm" tone="better" />
      </KeyFigures>,
    );
    expect(document.querySelector('[data-tone="better"]')).not.toBeNull();
    expect(document.querySelector('[data-rising="true"]')).not.toBeNull();
    expect(figureStyles).toMatch(
      /\.value\[data-tone="worse"\]\s*\{\s*color: var\(--studio-color-worse\)/,
    );
  });
});

describe("the extended small parts", () => {
  it("lights one segment of a level bar", () => {
    expect(squareSharesOf(31, 25, 4, 1)).toEqual([0, 1, 0, 0]);
    expect(squareSharesOf(5000, 2000, 5, undefined)).toEqual([1, 1, 0.5, 0, 0]);
    render(
      <SquareBar
        value={0}
        step={1}
        squares={4}
        mark="area-four"
        reading="Low"
        lit={2}
      />,
    );
    expect(parts("filled-square")).toHaveLength(1);
  });

  it("draws floating mini bars from a floor in the area tone", () => {
    expect(miniBarShapeOf({ value: 80, low: 20 }, 100, 0)).toEqual({
      base: 0.2,
      share: 0.6000000000000001,
    });
    expect(miniBarShapeOf({ value: 52 }, 56, 48)).toEqual({
      base: 0,
      share: 0.5,
    });
    expect(miniBarShapeOf({ value: 0 }, 0, 0)).toEqual({ base: 0, share: 0 });
    render(
      <MiniBars
        tone="area"
        bars={[
          { key: "a", value: 3, strong: true },
          { key: "b", value: 2, strong: false },
        ]}
      />,
    );
    expect(
      parts("mini-bar").map((bar) => bar.getAttribute("data-mark")),
    ).toEqual(["area-four", "area-two"]);
  });

  it("fills a meter with the mark it is given", () => {
    render(<PointsMeter share={0.5} reading="Half" mark="area-four" />);
    expect(document.querySelector('[data-mark="area-four"]')).not.toBeNull();
  });

  it("colours the area marks from the area steps", () => {
    for (const level of ["one", "two", "three", "four"]) {
      expect(markStyles).toContain(
        `.mark[data-mark="area-${level}"] {\n  background: var(--studio-color-matrix-area-${level});`,
      );
    }
  });
});

describe("the motion of the Garmin charts", () => {
  it.each([
    ["day line", lineStyles],
    ["level stacks", stackStyles],
    ["range columns", rangeStyles],
    ["latest runs", runStyles],
    ["key figures", figureStyles],
  ])("moves the %s only without reduced motion", (_, css) => {
    const moving = movingRules(css);
    expect(moving.length).toBeGreaterThan(0);
    for (const rule of moving) {
      expect(
        rule.media.some((each) => each.includes(MOTION)),
        rule.selector,
      ).toBe(true);
    }
  });
});
