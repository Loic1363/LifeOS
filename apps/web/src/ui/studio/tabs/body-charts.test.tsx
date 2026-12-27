import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../../test/css-rules";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import boardStyles from "./StudioBoard.module.css?raw";
import { BoardRow, StudioBoard } from "./StudioBoard";
import { centeredBarShapeOf } from "./MiniBars";
import timelineStyles from "./TimelineRows.module.css?raw";
import { TimelineRows } from "./TimelineRows";
import {
  dayIndexAt,
  keptApart,
  linePointsOf,
  lineValueOn,
  weightChartPlotOf,
  weightChartScalesOf,
  type WeightChartDay,
  type WeightChartFrame,
  type WeightChartInput,
} from "./weight-chart-model";
import chartStyles from "./WeightPlanChart.module.css?raw";
import { WeightPlanChart } from "./WeightPlanChart";
import { zeroBarsLayoutOf, type ZeroBar } from "./zero-bars-model";
import zeroStyles from "./ZeroBars.module.css?raw";
import { ZeroBars } from "./ZeroBars";

const MOTION = "(prefers-reduced-motion: no-preference)";
const INFO = { label: "About", text: "Explained" };
const DAY_MS = 86_400_000;
const FIRST = new Date(2026, 10, 1);

const on = (day: number): Date => new Date(FIRST.getTime() + day * DAY_MS);

const parts = (name: string): readonly Element[] => [
  ...document.querySelectorAll(`[data-part="${name}"]`),
];

function movingRules(css: string): readonly CssRule[] {
  return rulesOf(css).filter(({ body }) =>
    /(^|;)\s*(transition|animation)\b/.test(body),
  );
}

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

const ESTIMATED_DAY = 3;
const ESTIMATE = 93.2;
const WEIGHTS = [95.2, 94.4, 94, null, 93.4, 93.6, 94.4, 94.6, 93, 92.6];

function day(index: number, trend: number | null): WeightChartDay {
  return {
    key: `d${String(index)}`,
    date: on(index),
    weight: WEIGHTS[index] ?? (index === ESTIMATED_DAY ? ESTIMATE : null),
    trend,
    estimated: index === ESTIMATED_DAY ? ESTIMATE : null,
    title: `Day ${String(index)}`,
    lines: [
      trend === null ? "Not weighed" : `${String(trend)} kg`,
      trend === null ? "No trend" : `Trend ${String(trend)} kg`,
      "Plan 92–94 kg",
    ],
  };
}

const TRENDS = [95, 94.6, 94.2, null, 93.6, 93.4, 93.8, 94.2, 93.2, 92.8];

const INPUT: WeightChartInput = {
  days: TRENDS.map((trend, index) => day(index, trend)),
  band: [
    { date: on(0), low: 94, high: 95.5 },
    { date: on(9), low: 91.5, high: 93 },
  ],
  target: { value: 90, label: "Target 90 kg" },
  start: { date: on(0), value: 95, label: "Start 95 kg" },
  today: on(9),
  projection: [
    { date: on(9), value: 92.8 },
    { date: on(12), value: 90 },
  ],
  arrival: { date: on(12), value: 90, label: "at this pace · Nov 2026" },
  freshStart: { date: on(4), label: "Fresh start" },
  milestones: [
    {
      key: "m94",
      date: on(2),
      on: on(2),
      value: 94,
      label: "95",
      title: "Day 2",
      text: "Under 95 kg for the first time",
    },
    {
      key: "m93",
      date: on(9),
      on: on(9),
      value: 92.6,
      label: "93",
      title: "Day 9",
      text: "Under 93 kg for the first time",
    },
  ],
  domain: { from: on(0), to: on(12) },
  scale: {
    low: 89,
    high: 96,
    ticks: [90, 92, 94, 96].map((value) => ({
      value,
      label: String(value),
    })),
  },
  ticks: [
    { date: on(0), label: "1 Nov" },
    { date: on(1), label: "2 Nov" },
    { date: on(7), label: "8 Nov" },
  ],
};

const FRAME: WeightChartFrame = {
  width: 640,
  height: 300,
  left: 0,
  right: 40,
  top: 20,
  bottom: 26,
  tickRoom: 64,
  badgeRoom: 24,
  latestRoom: 8,
};

describe("the weight chart model", () => {
  it("runs one line through every logged weight, an estimated one included, across a day without any", () => {
    const points = linePointsOf(INPUT.days);

    expect(points.map((point) => point.value)).toEqual([
      95.2,
      94.4,
      94,
      ESTIMATE,
      93.4,
      93.6,
      94.4,
      94.6,
      93,
      92.6,
    ]);
    const gap = linePointsOf(
      INPUT.days.map((each, index) =>
        index === 5 ? { ...each, weight: null } : each,
      ),
    );
    expect(gap).toHaveLength(9);
    expect(
      weightChartPlotOf(
        {
          ...INPUT,
          band: [],
          days: INPUT.days.map((each, index) =>
            index === 5 ? { ...each, weight: null } : each,
          ),
        },
        FRAME,
      ).line,
    ).toHaveLength(1);
  });

  it("paints red only the parts of the line above the corridor", () => {
    const plot = weightChartPlotOf(INPUT, FRAME);
    const { y } = weightChartScalesOf(INPUT, FRAME);

    expect(plot.line.some((segment) => segment.over)).toBe(true);
    expect(plot.line.some((segment) => !segment.over)).toBe(true);
    const below = weightChartPlotOf(
      {
        ...INPUT,
        days: INPUT.days.map((each) => ({ ...each, weight: 91 })),
      },
      FRAME,
    );
    expect(below.line).toHaveLength(1);
    expect(below.line.every((segment) => !segment.over)).toBe(true);
    expect(y(96)).toBe(FRAME.top);
    expect(y(89)).toBe(FRAME.height - FRAME.bottom);
  });

  it("follows the chart curve of the theme, smooth or straight", () => {
    const smooth = weightChartPlotOf({ ...INPUT, band: [] }, FRAME);
    const straight = weightChartPlotOf(
      { ...INPUT, band: [] },
      FRAME,
      "straight",
    );

    expect(smooth.line[0]?.path).toContain("C");
    expect(straight.line[0]?.path).not.toContain("C");
    expect(straight.line[0]?.path).toMatch(/^M0,/);
  });

  it("reads the line on a day, between two weights, and nowhere outside them", () => {
    const points = linePointsOf(INPUT.days);

    expect(lineValueOn(points, on(4))).toBe(93.4);
    expect(lineValueOn(points, new Date(on(4).getTime() + DAY_MS / 2))).toBe(
      93.5,
    );
    expect(lineValueOn(points, on(-1))).toBeNull();
    expect(lineValueOn(points, on(10))).toBeNull();
  });

  it("puts each badge on its place and the latest point at the end of the line", () => {
    const { x, y } = weightChartScalesOf(INPUT, FRAME);
    const [first] = INPUT.milestones;
    if (first === undefined) {
      throw new Error("The input has no milestone");
    }
    const plot = weightChartPlotOf(
      { ...INPUT, milestones: [{ ...first, on: on(1), value: 94.4 }] },
      FRAME,
    );

    expect(plot.milestones[0]).toMatchObject({ x: x(on(1)), y: y(94.4) });
    expect(plot.latest).toEqual({ x: x(on(9)), y: y(92.6) });
  });

  it("places the corridor, its dotted top, the target, the start, today, the projection and its arrival", () => {
    const plot = weightChartPlotOf(INPUT, FRAME);
    const { x, y } = weightChartScalesOf(INPUT, FRAME);

    expect(plot.bandPath).toMatch(/Z$/);
    expect(plot.bandTopPath).toMatch(/^M0 /);
    expect(plot.target).toEqual({ y: y(90), label: "Target 90 kg" });
    expect(plot.start?.label).toBe("Start 95 kg");
    expect(plot.todayX).toBeCloseTo(x(on(9)));
    expect(plot.projectionPath).not.toBeNull();
    expect(plot.arrival).toMatchObject({ x: x(on(12)), y: y(90) });
    expect(plot.freshStart?.label).toBe("Fresh start");
    expect(plot.estimates).toHaveLength(1);
  });

  it("keeps the badges and the dates apart, off the latest point, and leaves out what is outside the period", () => {
    const plot = weightChartPlotOf(INPUT, FRAME);

    expect(plot.milestones.map((milestone) => milestone.label)).toEqual(["95"]);
    expect(plot.xTicks.map((tick) => tick.label)).toEqual(["1 Nov", "8 Nov"]);
    expect(
      keptApart([{ x: 0 }, { x: 10 }, { x: 30 }], 24).map(({ x }) => x),
    ).toEqual([0, 30]);
    const later = weightChartPlotOf(
      { ...INPUT, domain: { from: on(5), to: on(12) } },
      FRAME,
    );
    expect(later.milestones).toEqual([]);
    const earlier = weightChartPlotOf(
      { ...INPUT, milestones: INPUT.milestones.slice(0, 1) },
      FRAME,
    );
    expect(earlier.milestones.map((milestone) => milestone.label)).toEqual([
      "95",
    ]);
    expect(later.start).toBeNull();
    expect(later.freshStart).toBeNull();
  });

  it("finds the day nearest to a point", () => {
    const { timeAt, x } = weightChartScalesOf(INPUT, FRAME);

    expect(dayIndexAt(INPUT.days, x(on(4)) + 3, timeAt)).toBe(4);
    expect(dayIndexAt([], 10, timeAt)).toBeNull();
  });
});

function chart(change: Partial<Parameters<typeof WeightPlanChart>[0]> = {}) {
  return render(
    <WeightPlanChart
      title="Since Nov 2026"
      summary="Ten days"
      input={INPUT}
      empty={false}
      emptyMessage="No trend yet"
      info={INFO}
      aside={<span>Period</span>}
      {...change}
    />,
  );
}

describe("the weight chart", () => {
  it("draws the band, the target, today, the projection, the weight line, its red part and the badges, with no fill under the line", () => {
    chart();

    expect(
      screen.getByRole("heading", { name: "Since Nov 2026" }),
    ).toBeVisible();
    expect(screen.getByText("Period")).toBeInTheDocument();
    expect(parts("weight-band")).toHaveLength(1);
    expect(parts("weight-band-edge")).toHaveLength(1);
    expect(parts("weight-target")).toHaveLength(1);
    expect(parts("weight-today")).toHaveLength(1);
    expect(parts("weight-projection")).toHaveLength(1);
    expect(parts("weight-arrival")).toHaveLength(1);
    expect(parts("weight-weigh-ins").length).toBeGreaterThan(0);
    expect(parts("weight-over-plan").length).toBeGreaterThan(0);
    expect(parts("weight-trend")).toHaveLength(0);
    expect(parts("weight-milestone")).toHaveLength(1);
    expect(parts("weight-estimate")).toHaveLength(1);
    expect(screen.getByText("Target 90 kg")).toBeInTheDocument();
    expect(screen.getByText("Start 95 kg")).toBeInTheDocument();
    expect(screen.getByText("Fresh start")).toBeInTheDocument();
    for (const path of [
      ...parts("weight-weigh-ins"),
      ...parts("weight-over-plan"),
    ]) {
      expect(path.getAttribute("d")).not.toMatch(/Z/);
    }
  });

  it("styles the line thin in the text colour, its red part in the over-plan colour, the badges ringed in Body step two, and the band neutral", () => {
    const rules = rulesOf(chartStyles);
    const bodyOf = (selector: string): string =>
      rules.find((rule) => rule.selector === selector)?.body ?? "";

    expect(bodyOf(".line")).toContain("var(--studio-color-text)");
    expect(bodyOf(".line")).toContain("var(--studio-size-weight-line)");
    expect(bodyOf('.line[data-over="true"]')).toContain(
      "var(--studio-color-over-plan)",
    );
    expect(bodyOf('.line[data-over="true"]')).not.toContain("stroke-width");
    expect(bodyOf(".badgeRing")).toContain("var(--studio-color-window)");
    expect(bodyOf(".badgeRing")).toContain(
      "var(--studio-color-matrix-area-two)",
    );
    expect(bodyOf(".badgeNumber")).toContain("var(--studio-color-text)");
    expect(bodyOf(".band")).toContain("var(--studio-color-text)");
    expect(bodyOf(".bandEdge")).toContain("stroke-dasharray");
    expect(bodyOf(".line")).not.toContain("fill: var");
  });

  it("puts the cursor dot on the line of the day read", () => {
    chart();
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "End" });
    fireEvent.keyDown(reader ?? document.body, { key: "ArrowLeft" });
    const dot = parts("weight-cursor-dot")[0];
    const latest = parts("weight-latest")[0];

    expect(dot?.getAttribute("cy")).not.toBeNull();
    expect(Number(dot?.getAttribute("cy"))).toBeLessThan(
      Number(latest?.getAttribute("cy")),
    );
  });

  it("shows the box of the day read with the keyboard, its date, weight, trend and corridor", () => {
    chart();
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "End" });
    fireEvent.keyDown(reader ?? document.body, { key: "ArrowLeft" });

    expect(parts("weight-cursor")).toHaveLength(1);
    expect(screen.getByText("Day 8")).toBeInTheDocument();
    expect(screen.getByText("93.2 kg")).toBeInTheDocument();
    expect(
      screen.getByText("Trend 93.2 kg · Plan 92–94 kg"),
    ).toBeInTheDocument();
    expect(document.querySelector('[class*="tooltipNote"]')).toBeNull();
  });

  it("leaves the cursor dot off a badge, the badge marking the day", () => {
    chart();
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "Home" });
    fireEvent.keyDown(reader ?? document.body, { key: "ArrowRight" });
    expect(parts("weight-cursor-dot")).toHaveLength(1);

    fireEvent.keyDown(reader ?? document.body, { key: "ArrowRight" });
    expect(parts("weight-cursor")).toHaveLength(1);
    expect(parts("weight-cursor-dot")).toHaveLength(0);
    expect(
      screen.getByText(/Under 95 kg for the first time|Plan 92–94 kg/),
    ).toBeInTheDocument();
  });

  it("says Not weighed on a day without a weigh-in", () => {
    chart();
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "Home" });
    for (let step = 0; step < 3; step += 1) {
      fireEvent.keyDown(reader ?? document.body, { key: "ArrowRight" });
    }

    expect(screen.getByText("Not weighed")).toBeInTheDocument();
  });

  it("says so in one line without a trend", () => {
    chart({ empty: true });

    expect(screen.getByText("No trend yet")).toBeInTheDocument();
    expect(parts("weight-chart")).toHaveLength(0);
  });

  it.each([false, true])(
    "starts no animation and is complete on its first render, reduced motion %s",
    (reducedMotion) => {
      setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion });
      const { rerender } = chart();

      expect(calls).toEqual([]);
      expect(parts("weight-weigh-ins").length).toBeGreaterThan(0);
      expect(parts("weight-milestone")).toHaveLength(1);
      expect(parts("weight-latest")).toHaveLength(1);
      expect(
        document.querySelectorAll("[data-draw], [data-fade], [data-pop]"),
      ).toHaveLength(0);
      rerender(
        <WeightPlanChart
          title="Last 30 days"
          summary="Ten days"
          input={{ ...INPUT, domain: { from: on(1), to: on(12) } }}
          empty={false}
          emptyMessage="No trend yet"
          info={INFO}
        />,
      );
      expect(calls).toEqual([]);
    },
  );
});

const BARS: readonly ZeroBar[] = [
  {
    key: "a",
    title: "Week 48",
    label: "W48",
    value: -0.4,
    valueLabel: "−0.4",
    valueText: "−0.4 kg",
    role: "accent",
  },
  {
    key: "b",
    title: "Week 49",
    label: "W49",
    value: null,
    valueLabel: "",
    valueText: "No trend this week",
    role: "neutral",
  },
  {
    key: "c",
    title: "Week 50",
    label: "W50",
    value: 0.2,
    valueLabel: "+0.2",
    valueText: "+0.2 kg · in progress",
    role: "neutral",
    current: true,
  },
];

describe("the bars around zero", () => {
  it("puts the zero line where the values above and below share the height", () => {
    const layout = zeroBarsLayoutOf([-0.4, null, 0.2], 120, 2);

    expect(layout.zero).toBeCloseTo(40);
    expect(layout.shapes[0]?.top).toBeCloseTo(40);
    expect(layout.shapes[0]?.height).toBeCloseTo(80);
    expect(layout.shapes[0]?.below).toBe(true);
    expect(layout.shapes[1]).toBeNull();
    expect(layout.shapes[2]?.top).toBeCloseTo(0);
    expect(layout.shapes[2]?.height).toBeCloseTo(40);
    expect(layout.shapes[2]?.below).toBe(false);
    expect(zeroBarsLayoutOf([0, 0], 100, 2).zero).toBe(50);
    expect(zeroBarsLayoutOf([0], 100, 2).shapes[0]?.height).toBe(2);
  });

  it("draws each bar in the accent or neutral, an empty slot, values and labels, and a box", () => {
    render(
      <ZeroBars
        title="Trend per week"
        summary="Three weeks"
        bars={BARS}
        replayKey="a"
        emptyMessage="No weeks"
        empty={false}
        info={INFO}
      />,
    );

    const drawn = parts("zero-bar");
    expect(drawn.map((bar) => bar.getAttribute("data-mark"))).toEqual([
      "area-two",
      "neutral",
    ]);
    expect(drawn[1]?.getAttribute("data-progress")).toBe("true");
    expect(parts("zero-empty")).toHaveLength(1);
    expect(screen.getByText("−0.4")).toBeInTheDocument();
    expect(screen.getByText("W50")).toBeInTheDocument();
    const reader = document.querySelector("[aria-valuetext]");
    fireEvent.keyDown(reader ?? document.body, { key: "Home" });
    expect(screen.getByText("Week 48")).toBeInTheDocument();
  });

  it("names in its title the bars it shows", () => {
    render(
      <ZeroBars
        title="Trend per week"
        summary="Three weeks"
        bars={BARS}
        replayKey="a"
        emptyMessage="No weeks"
        empty={false}
        info={INFO}
        titleOf={(count) => `Last ${String(count)} weeks`}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Last 3 weeks" }),
    ).toBeInTheDocument();
  });

  it("grows only without reduced motion and says so without bars", () => {
    render(
      <ZeroBars
        title="Trend per week"
        summary="Three weeks"
        bars={BARS}
        replayKey="a"
        emptyMessage="No weeks"
        empty={false}
        info={INFO}
      />,
    );
    expect(calls).toHaveLength(2);
    calls = [];
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    render(
      <ZeroBars
        title="Weekdays"
        summary="None"
        bars={[]}
        replayKey="b"
        emptyMessage="No weekday yet"
        empty
        info={INFO}
      />,
    );
    expect(calls).toEqual([]);
    expect(screen.getByText("No weekday yet")).toBeInTheDocument();
  });
});

describe("the timeline", () => {
  it("lists its rows with their kind", () => {
    render(
      <TimelineRows
        title="Timeline"
        rows={[
          {
            key: "s",
            label: "Start",
            date: "1 Sep",
            value: "95 kg",
            kind: "past",
          },
          {
            key: "t",
            label: "Today",
            date: "16 Dec",
            value: "91 kg",
            kind: "now",
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Timeline" })).toBeVisible();
    expect(
      parts("timeline-row").map((row) => row.getAttribute("data-kind")),
    ).toEqual(["past", "now"]);
    expect(screen.getByText("91 kg")).toBeInTheDocument();
  });
});

describe("the small bars around zero", () => {
  it("rise from the zero line or hang under it", () => {
    expect(centeredBarShapeOf(0.5, [0.5, -1.5])).toEqual({
      base: 0.75,
      share: 0.25,
    });
    expect(centeredBarShapeOf(-1.5, [0.5, -1.5])).toEqual({
      base: 0,
      share: 0.75,
    });
    expect(centeredBarShapeOf(0, [0, 0])).toEqual({ base: 0, share: 0 });
  });
});

describe("a board whose last row fills the panel", () => {
  it("lays a whole row across the board", () => {
    render(
      <StudioBoard fills>
        <BoardRow layout="whole">
          <span>Chart</span>
        </BoardRow>
      </StudioBoard>,
    );

    expect(document.querySelector('[data-fills="true"]')).not.toBeNull();
    expect(document.querySelector('[data-layout="whole"]')).not.toBeNull();
    expect(
      rulesOf(boardStyles).some(
        (rule) => rule.selector === '.board[data-fills="true"]',
      ),
    ).toBe(true);
  });
});

describe("the motion of the Body charts", () => {
  it.each([
    ["weight chart", chartStyles],
    ["bars around zero", zeroStyles],
    ["timeline", timelineStyles],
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
