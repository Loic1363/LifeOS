import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { defaultScale } from "../../style";
import { BarChart } from "./BarChart";
import type { ChartBar } from "./bar-chart-model";
import { LineChart, type LineChartProps } from "./LineChart";
import { ProgressBar, ProgressTrack } from "./ProgressBar";
import { TrendChart } from "./TrendChart";

const { chartMetricsPx } = defaultScale;

const formatKilograms = (value: number): string => `${String(value)} kg`;

function day(dayOfMonth: number): Date {
  return new Date(2026, 10, dayOfMonth);
}

const WEIGHTS = [101, 100.6, 100.9, 100.2].map((value, index) => ({
  date: day(9 + index),
  value,
}));

function renderWeightChart(props: Partial<LineChartProps> = {}): HTMLElement {
  render(
    <LineChart
      title="Weight"
      summary="Four weights from 101 kg to 100.2 kg."
      series={[
        { id: "weight", label: "Weight", points: WEIGHTS, tone: "strong" },
      ]}
      formatValue={formatKilograms}
      {...props}
    />,
  );
  return screen.getByRole("figure", { name: "Weight" });
}

const WEEKS: readonly ChartBar[] = [8.6, 12.1, 4].map((value, index) => ({
  key: `2026-W${String(44 + index)}`,
  label: `W${String(44 + index)}`,
  title: `Week ${String(44 + index)}`,
  value,
  valueText: `${String(value)} units`,
}));

describe("LineChart", () => {
  it("is a figure with a title and a summary for screen readers", () => {
    const figure = renderWeightChart();
    expect(
      within(figure).getByRole("heading", { name: "Weight" }),
    ).toBeInTheDocument();
    const reader = within(figure).getByRole("slider", {
      name: "Weight, point by point",
    });
    expect(reader).toHaveAccessibleDescription(
      "Four weights from 101 kg to 100.2 kg.",
    );
    expect(figure.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("highlights the last point with a dashed marker", () => {
    const figure = renderWeightChart();
    const latest = figure.querySelector('[data-part="latest"]');
    expect(latest?.querySelector("line")).not.toBeNull();
    expect(latest?.querySelector("circle")).not.toBeNull();
    expect(within(figure).getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      "Thu 12 Nov 2026: 100.2 kg",
    );
  });

  it("reaches every point with the keyboard and shows its date and value", () => {
    const figure = renderWeightChart();
    const reader = within(figure).getByRole("slider");
    expect(reader).toHaveAttribute("tabindex", "0");
    expect(reader).toHaveAttribute("aria-valuemax", "4");

    fireEvent.focus(reader);
    expect(reader).toHaveAttribute("aria-valuenow", "4");
    expect(within(figure).getByText("Thu 12 Nov 2026")).toBeInTheDocument();
    expect(within(figure).getByText("100.2 kg")).toBeInTheDocument();

    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Wed 11 Nov 2026: 100.9 kg",
    );
    expect(within(figure).getByText("100.9 kg")).toBeInTheDocument();
    expect(figure.querySelector('[data-part="active"]')).not.toBeNull();

    fireEvent.keyDown(reader, { key: "Home" });
    expect(reader).toHaveAttribute("aria-valuetext", "Mon 9 Nov 2026: 101 kg");
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuenow", "1");
    fireEvent.keyDown(reader, { key: "End" });
    fireEvent.keyDown(reader, { key: "ArrowRight" });
    expect(reader).toHaveAttribute("aria-valuenow", "4");

    fireEvent.blur(reader);
    expect(within(figure).queryByText("Thu 12 Nov 2026")).toBeNull();
  });

  it("shows the nearest point under the pointer and hides it on leaving", () => {
    const figure = renderWeightChart();
    const reader = within(figure).getByRole("slider");
    fireEvent.pointerMove(reader, { clientX: 0 });
    expect(within(figure).getByText("Mon 9 Nov 2026")).toBeInTheDocument();
    expect(within(figure).getByText("101 kg")).toBeInTheDocument();
    fireEvent.pointerLeave(reader);
    expect(within(figure).queryByText("Mon 9 Nov 2026")).toBeNull();
  });

  it("draws one path per series, the band, the reference and the annotations", () => {
    const figure = renderWeightChart({
      series: [
        { id: "weight", label: "Weight", points: WEIGHTS, tone: "strong" },
        {
          id: "middle",
          label: "Plan",
          points: WEIGHTS.map((point) => ({ ...point, value: 100.5 })),
          dashed: true,
        },
      ],
      band: {
        label: "Corridor",
        points: WEIGHTS.map((point) => ({
          date: point.date,
          low: 99.5,
          high: 101.5,
        })),
      },
      reference: { value: 100, label: "Target 100 kg" },
      annotations: [{ date: day(9), value: 101, label: "Start 101 kg" }],
    });
    expect(figure.querySelectorAll('[data-part="line"]')).toHaveLength(2);
    expect(
      figure.querySelector('[data-part="line"][data-tone="strong"]'),
    ).not.toBeNull();
    expect(
      figure.querySelector('[data-part="line"][data-dashed="true"]'),
    ).not.toBeNull();
    expect(figure.querySelector('[data-part="band"]')).toHaveAttribute(
      "fill",
      expect.stringMatching(/^url\(#.+\)$/),
    );
    expect(figure.querySelector("pattern")).not.toBeNull();
    expect(within(figure).getByText("Target 100 kg")).toHaveAttribute(
      "data-align",
      "start",
    );
    expect(within(figure).getByText("Start 101 kg")).toBeInTheDocument();
  });

  it("shows the hatched surface with a short message below two points", () => {
    const figure = renderWeightChart({
      series: [{ id: "weight", label: "Weight", points: WEIGHTS.slice(0, 1) }],
      emptyMessage: "Log two weights to see the curve",
    });
    expect(
      within(figure).getByText("Log two weights to see the curve"),
    ).toBeInTheDocument();
    expect(figure.querySelector("svg")).toBeNull();
    expect(within(figure).queryByRole("slider")).toBeNull();
  });

  it("shows what stands beside its title", () => {
    const figure = renderWeightChart({ aside: <button>30D</button> });
    expect(
      within(figure).getByRole("button", { name: "30D" }),
    ).toBeInTheDocument();
  });
});

describe("LineChart moving day by day", () => {
  const GAPPED = [
    { date: day(9), value: 101 },
    { date: day(11), value: 100.6 },
    { date: day(14), value: 100.2 },
  ];

  function renderDaily(): HTMLElement {
    return renderWeightChart({
      series: [
        { id: "weight", label: "Weight", points: GAPPED, tone: "strong" },
      ],
      domain: { from: day(8), to: day(14) },
      cursor: "days",
      missingValueText: "No weigh-in",
    });
  }

  it("stops on every calendar day of the period", () => {
    const reader = within(renderDaily()).getByRole("slider");
    expect(reader).toHaveAttribute("aria-valuemax", "7");
    fireEvent.focus(reader);
    const seen: (string | null)[] = [];
    fireEvent.keyDown(reader, { key: "Home" });
    for (let step = 0; step < 7; step += 1) {
      seen.push(reader.getAttribute("aria-valuetext"));
      fireEvent.keyDown(reader, { key: "ArrowRight" });
    }
    expect(seen).toEqual([
      "Sun 8 Nov 2026: No weigh-in",
      "Mon 9 Nov 2026: 101 kg",
      "Tue 10 Nov 2026: No weigh-in",
      "Wed 11 Nov 2026: 100.6 kg",
      "Thu 12 Nov 2026: No weigh-in",
      "Fri 13 Nov 2026: No weigh-in",
      "Sat 14 Nov 2026: 100.2 kg",
    ]);
  });

  it("shows No weigh-in in the tooltip of a day without a weight", () => {
    const figure = renderDaily();
    const reader = within(figure).getByRole("slider");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });
    expect(within(figure).getByText("No weigh-in")).toBeInTheDocument();
    expect(figure.querySelector('[data-part="active"] circle')).toBeNull();
  });

  it("marks each measured day with a small point", () => {
    expect(renderDaily().querySelectorAll('[data-part="dot"]')).toHaveLength(3);
  });

  it("keeps moving between measured points by default", () => {
    const figure = renderWeightChart({
      series: [{ id: "weight", label: "Weight", points: GAPPED }],
      domain: { from: day(8), to: day(14) },
    });
    expect(within(figure).getByRole("slider")).toHaveAttribute(
      "aria-valuemax",
      "3",
    );
    expect(figure.querySelectorAll('[data-part="dot"]')).toHaveLength(0);
  });
});

describe("LineChart with a projection and a corridor", () => {
  const CORRIDOR = {
    label: "Corridor",
    points: [
      { date: day(9), low: 100, high: 100.8 },
      { date: day(12), low: 100, high: 100.8 },
    ],
  };

  it("draws the projection as its own dashed tone", () => {
    const figure = renderWeightChart({
      series: [
        { id: "weight", label: "Weight", points: WEIGHTS, tone: "strong" },
        {
          id: "projection",
          label: "Projection",
          points: [
            { date: day(12), value: 100.2 },
            { date: day(20), value: 99 },
          ],
          tone: "projection",
        },
      ],
      domain: { from: day(9), to: day(20) },
    });
    expect(
      figure.querySelector('[data-part="line"][data-tone="projection"]'),
    ).not.toBeNull();
  });

  it("colours the parts of the weight line outside the corridor", () => {
    const figure = renderWeightChart({
      band: CORRIDOR,
      markOutsideBand: true,
    });
    const outside = figure.querySelectorAll(
      '[data-part="line"][data-outside="true"]',
    );
    const inside = figure.querySelectorAll(
      '[data-part="line"][data-outside="false"]',
    );
    expect(outside.length).toBeGreaterThan(0);
    expect(inside.length).toBeGreaterThan(0);
  });

  it("names the side of the corridor in the tooltip of a measured day outside it", () => {
    const figure = renderWeightChart({
      band: CORRIDOR,
      markOutsideBand: true,
    });
    const reader = within(figure).getByRole("slider");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "Home" });
    expect(within(figure).getByText("Above corridor")).toBeInTheDocument();
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Mon 9 Nov 2026: 101 kg, above corridor",
    );
    fireEvent.keyDown(reader, { key: "ArrowRight" });
    expect(within(figure).queryByText("Above corridor")).toBeNull();
  });

  it("keeps one line in the normal colour without asking for it", () => {
    const figure = renderWeightChart({ band: CORRIDOR });
    expect(
      figure.querySelectorAll('[data-part="line"][data-outside="true"]'),
    ).toHaveLength(0);
  });
});

describe("BarChart", () => {
  function renderWeeks(bars: readonly ChartBar[] = WEEKS): HTMLElement {
    render(
      <BarChart
        title="Alcohol per week"
        summary="Three weeks, 4 units this week."
        bars={bars}
        limit={{ value: 14, label: "Limit 14 units" }}
      />,
    );
    return screen.getByRole("figure", { name: "Alcohol per week" });
  }

  it("draws one bar per period, the last one emphasized, and the limit", () => {
    const figure = renderWeeks();
    const bars = [...figure.querySelectorAll('[data-part="bar"]')];
    expect(bars.map((bar) => bar.getAttribute("data-emphasis"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    expect(within(figure).getByText("Limit 14 units")).toHaveAttribute(
      "data-align",
      "end",
    );
    for (const label of ["W44", "W45", "W46"]) {
      expect(within(figure).getByText(label)).toBeInTheDocument();
    }
  });

  it("draws the limit label above the last bar when that bar passes the limit, never over it", () => {
    const figure = renderWeeks(
      WEEKS.map((week, index) =>
        index === WEEKS.length - 1 ? { ...week, value: 19 } : week,
      ),
    );
    const last = [...figure.querySelectorAll('[data-part="bar"]')].at(-1);
    const label = within(figure).getByText("Limit 14 units");
    const line = figure.querySelector('[data-part="reference"] line');

    expect(Number(last?.getAttribute("y"))).toBeLessThan(
      Number(line?.getAttribute("y1")),
    );
    expect(Number(label.getAttribute("y"))).toBeLessThan(
      Number(last?.getAttribute("y")),
    );
  });

  it("keeps the limit label on its line when the last bar stays below", () => {
    const figure = renderWeeks();
    const label = within(figure).getByText("Limit 14 units");
    const line = figure.querySelector('[data-part="reference"] line');

    expect(Number(label.getAttribute("y"))).toBeLessThan(
      Number(line?.getAttribute("y1")),
    );
    expect(
      Number(line?.getAttribute("y1")) - Number(label.getAttribute("y")),
    ).toBeLessThanOrEqual(chartMetricsPx.labelGap);
  });

  it("has a title, a summary and bars reachable with the keyboard", () => {
    const figure = renderWeeks();
    const reader = within(figure).getByRole("slider", {
      name: "Alcohol per week, bar by bar",
    });
    expect(reader).toHaveAccessibleDescription(
      "Three weeks, 4 units this week.",
    );
    expect(reader).toHaveAttribute("aria-valuetext", "Week 46: 4 units");

    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuetext", "Week 45: 12.1 units");
    expect(within(figure).getByText("Week 45")).toBeInTheDocument();
    expect(within(figure).getByText("12.1 units")).toBeInTheDocument();
    expect(
      figure.querySelector('[data-part="bar"][data-active="true"]'),
    ).not.toBeNull();
  });

  it("shows a tooltip under the pointer", () => {
    const figure = renderWeeks();
    fireEvent.pointerMove(within(figure).getByRole("slider"), { clientX: 0 });
    expect(within(figure).getByText("8.6 units")).toBeInTheDocument();
  });

  it("shows the hatched surface with a short message below two bars", () => {
    const figure = renderWeeks(WEEKS.slice(0, 1));
    expect(within(figure).getByText("Not enough data yet")).toBeInTheDocument();
    expect(figure.querySelector("svg")).toBeNull();
  });

  it("shows a note under its plot when it is given one", () => {
    render(
      <BarChart
        title="Running · 12 weeks"
        summary="Twelve weeks of running."
        bars={WEEKS}
        size="sm"
        note="14.2 km a week on average"
      />,
    );
    const figure = screen.getByRole("figure", { name: "Running · 12 weeks" });
    expect(
      within(figure).getByText("14.2 km a week on average"),
    ).toBeInTheDocument();
    expect(renderWeeks().querySelector("p + div + p")).toBeNull();
  });
});

describe("a chart with an insight", () => {
  const record = {
    parts: [
      { text: "4", figure: true },
      { text: " units this week, your lowest in 3 weeks", figure: false },
    ],
    tone: "good",
  } as const;

  function renderBars(
    props: Partial<Parameters<typeof BarChart>[0]> = {},
  ): HTMLElement {
    render(
      <BarChart
        title="Alcohol per week"
        summary="Three weeks, 4 units this week."
        bars={WEEKS}
        {...props}
      />,
    );
    return screen.getByRole("figure", { name: "Alcohol per week" });
  }

  it("shows the sentence in its caption, beside the title", () => {
    const figure = renderBars({ insight: record });
    const sentence = figure.querySelector('[data-part="insight"]');

    expect(sentence).toHaveTextContent(
      "4 units this week, your lowest in 3 weeks",
    );
    expect(sentence?.parentElement).toBe(figure.querySelector("figcaption"));
    expect(sentence?.previousElementSibling).toBe(
      within(figure).getByRole("heading", { name: "Alcohol per week" }),
    );
    expect(sentence).toHaveAttribute(
      "title",
      "4 units this week, your lowest in 3 weeks",
    );
  });

  it("marks only the number as the figure, with the tone of the fact", () => {
    const figure = renderBars({ insight: record });
    const figures = figure.querySelectorAll('[data-part="insight-figure"]');

    expect(figures).toHaveLength(1);
    expect(figures[0]).toHaveTextContent(/^4$/);
    expect(figure.querySelector('[data-part="insight"]')).toHaveAttribute(
      "data-tone",
      "good",
    );
  });

  it("keeps the sentence before what stands beside the title", () => {
    const figure = renderBars({
      insight: { ...record, tone: "bad" },
      aside: <span>Legend</span>,
    });
    const caption = figure.querySelector("figcaption");

    expect(
      [...(caption?.children ?? [])].map((child) => child.tagName),
    ).toEqual(["H3", "P", "SPAN"]);
    expect(caption).toHaveAttribute("data-insight", "true");
    expect(figure.querySelector('[data-part="insight"]')).toHaveAttribute(
      "data-tone",
      "bad",
    );
  });

  it("has no sentence and no marker without an insight", () => {
    const figure = renderBars();

    expect(figure.querySelector('[data-part="insight"]')).toBeNull();
    expect(figure.querySelector('[data-part="insight-marker"]')).toBeNull();
    expect(figure.querySelector("figcaption")).toHaveAttribute(
      "data-insight",
      "false",
    );
  });

  it("draws a short tick above the marked bar", () => {
    const figure = renderBars({ insight: record, markedKey: "2026-W45" });
    const tick = figure.querySelector('line[data-part="insight-marker"]');
    const bar = figure.querySelectorAll('rect[data-part="bar"]')[1];
    const barTop = Number(bar?.getAttribute("y"));
    const barCenter =
      Number(bar?.getAttribute("x")) + Number(bar?.getAttribute("width")) / 2;

    expect(
      figure.querySelectorAll('[data-part="insight-marker"]'),
    ).toHaveLength(1);
    expect(Number(tick?.getAttribute("x1"))).toBeCloseTo(barCenter);
    expect(Number(tick?.getAttribute("x2"))).toBeCloseTo(barCenter);
    expect(Number(tick?.getAttribute("y1"))).toBeCloseTo(
      barTop - chartMetricsPx.insightTickGap,
    );
    expect(Number(tick?.getAttribute("y2"))).toBeCloseTo(
      barTop - chartMetricsPx.insightTickGap - chartMetricsPx.insightTick,
    );
    expect(Number(tick?.getAttribute("y2"))).toBeGreaterThanOrEqual(0);
  });

  it("draws no tick for a period that is not on the chart", () => {
    const figure = renderBars({ insight: record, markedKey: "2026-W12" });

    expect(figure.querySelector('[data-part="insight"]')).not.toBeNull();
    expect(figure.querySelector('[data-part="insight-marker"]')).toBeNull();
  });

  it("draws a ring on the marked point of a line", () => {
    const figure = renderWeightChart({
      insight: record,
      markedDate: day(11),
    });
    const ring = figure.querySelector('circle[data-part="insight-marker"]');
    const latest = figure.querySelector('[data-part="latest"] circle');

    expect(figure.querySelector('[data-part="insight"]')).toHaveTextContent(
      "4 units this week, your lowest in 3 weeks",
    );
    expect(ring).toHaveAttribute("r", String(chartMetricsPx.insightRing));
    expect(Number(ring?.getAttribute("cx"))).toBeLessThan(
      Number(latest?.getAttribute("cx")),
    );
  });

  it("rings the latest point when the sentence is about it", () => {
    const figure = renderWeightChart({ markedDate: day(12) });
    const ring = figure.querySelector('circle[data-part="insight-marker"]');
    const latest = figure.querySelector('[data-part="latest"] circle');

    expect(ring?.getAttribute("cx")).toBe(latest?.getAttribute("cx"));
    expect(ring?.getAttribute("cy")).toBe(latest?.getAttribute("cy"));
  });

  it("draws no ring for a day outside the chart", () => {
    const figure = renderWeightChart({
      markedDate: day(5),
      domain: { from: day(9), to: day(12) },
    });

    expect(figure.querySelector('[data-part="insight-marker"]')).toBeNull();
  });
});

describe("TrendChart", () => {
  const SUMMARY = "Weight from 101 kg on 9 Nov to 100.2 kg on 12 Nov.";

  it("is an image described by its summary", () => {
    render(<TrendChart summary={SUMMARY} points={WEIGHTS} />);
    expect(screen.getByRole("img", { name: SUMMARY })).toBeInTheDocument();
  });

  it("draws one thin line, a baseline and a dashed marker dropping from the latest point", () => {
    render(<TrendChart summary={SUMMARY} points={WEIGHTS} />);
    const chart = screen.getByRole("img", { name: SUMMARY });
    expect(chart.querySelectorAll('[data-part="line"]')).toHaveLength(1);
    expect(chart.querySelector('[data-part="baseline"]')).not.toBeNull();
    const latest = chart.querySelector('[data-part="latest"]');
    const marker = latest?.querySelector("line");
    const point = latest?.querySelector("circle");
    expect(marker?.getAttribute("x1")).toBe(point?.getAttribute("cx"));
    expect(marker?.getAttribute("y1")).toBe(point?.getAttribute("cy"));
    expect(chart.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("labels its time axis and has no value axis", () => {
    render(<TrendChart summary={SUMMARY} points={WEIGHTS} />);
    const chart = screen.getByRole("img", { name: SUMMARY });
    expect(
      chart.querySelectorAll('text[data-axis="time"]').length,
    ).toBeGreaterThanOrEqual(2);
    expect(chart.querySelector('text[data-axis="value"]')).toBeNull();
  });

  it("shows the hatched surface with a short message below two points", () => {
    render(
      <TrendChart
        summary="No weight yet."
        points={WEIGHTS.slice(0, 1)}
        emptyMessage="Log two weights to see the journey"
      />,
    );
    const chart = screen.getByRole("img", { name: "No weight yet." });
    expect(
      within(chart).getByText("Log two weights to see the journey"),
    ).toBeInTheDocument();
    expect(chart.querySelector("svg")).toBeNull();
  });
});

describe("ProgressBar", () => {
  it("shows a label, a value and the filled part", () => {
    render(
      <ProgressBar
        label="Weight journey"
        value="27 %"
        fraction={0.2698}
        detail="111.5 → 103 → 80 kg"
      />,
    );
    const bar = screen.getByRole("progressbar", { name: "Weight journey" });
    expect(bar).toHaveAttribute("aria-valuenow", "27");
    expect(bar).toHaveAttribute("aria-valuetext", "27 %");
    expect(bar.firstElementChild).toHaveStyle({ width: "27%" });
    expect(screen.getByText("111.5 → 103 → 80 kg")).toBeInTheDocument();
  });

  it("never fills less than nothing or more than everything", () => {
    render(
      <>
        <ProgressBar
          label="Over"
          value="16 of 14"
          fraction={1.15}
          tone="over"
        />
        <ProgressBar label="Back" value="−4 %" fraction={-0.04} />
        <ProgressBar label="Unknown" value="–" fraction={null} />
      </>,
    );
    const over = screen.getByRole("progressbar", { name: "Over" });
    expect(over).toHaveAttribute("aria-valuenow", "100");
    expect(over.firstElementChild).toHaveAttribute("data-tone", "over");
    expect(screen.getByRole("progressbar", { name: "Back" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    expect(
      screen.getByRole("progressbar", { name: "Unknown" }),
    ).toHaveAttribute("aria-valuenow", "0");
  });

  it("puts its detail under the bar by default and beside the label when inline", () => {
    const { container } = render(
      <>
        <ProgressBar
          label="Stacked"
          value="27 %"
          fraction={0.27}
          detail="under the bar"
        />
        <ProgressBar
          label="Inline"
          value="18.4 of 20 km"
          fraction={0.92}
          detail="3 runs"
          layout="inline"
        />
      </>,
    );
    const [stacked, inline] = [...container.children];
    expect(stacked).toHaveAttribute("data-layout", "stacked");
    expect(inline).toHaveAttribute("data-layout", "inline");
    const stackedBar = screen.getByRole("progressbar", { name: "Stacked" });
    const inlineBar = screen.getByRole("progressbar", { name: "Inline" });
    expect(
      stackedBar.compareDocumentPosition(screen.getByText("under the bar")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      inlineBar.compareDocumentPosition(screen.getByText("3 runs")) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    expect(inline?.querySelector("p")).toBeNull();
  });

  it("can be muted", () => {
    render(
      <ProgressBar
        label="Drinks energy"
        value="778 kcal"
        fraction={0.4}
        tone="muted"
      />,
    );
    expect(
      screen.getByRole("progressbar", { name: "Drinks energy" })
        .firstElementChild,
    ).toHaveAttribute("data-tone", "muted");
  });
});

describe("ProgressTrack", () => {
  it("is a progress bar named by its label or by another element", () => {
    render(
      <>
        <ProgressTrack
          label="Under 100 kg"
          fraction={0.852}
          valueText="1.7 kg to go"
        />
        <span id="milestone-title">Under 95 kg</span>
        <ProgressTrack
          labelledBy="milestone-title"
          fraction={null}
          valueText="5 kg to go"
        />
      </>,
    );
    const named = screen.getByRole("progressbar", { name: "Under 100 kg" });
    expect(named).toHaveAttribute("aria-valuenow", "85");
    expect(named).toHaveAttribute("aria-valuetext", "1.7 kg to go");
    expect(
      screen.getByRole("progressbar", { name: "Under 95 kg" }),
    ).toHaveAttribute("aria-valuenow", "0");
  });
});

describe("ProgressBar placeholder", () => {
  it("shows a text in place of the track", () => {
    render(
      <ProgressBar
        label="Gym"
        value="0 / 100"
        fraction={null}
        detail="Planned next"
        layout="inline"
        placeholder="Not tracked yet"
      />,
    );
    expect(screen.getByText("Not tracked yet")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("Gym")).toBeInTheDocument();
    expect(screen.getByText("0 / 100")).toBeInTheDocument();
    expect(screen.getByText("Planned next")).toBeInTheDocument();
  });
});

describe("ProgressBar badges", () => {
  it("shows its badges before the detail, each with its direction", () => {
    render(
      <ProgressBar
        label="Alcohol this week"
        value="9 of 7 max"
        fraction={9 / 7}
        tone="over"
        detail="4.5 L of beer"
        badges={[
          { direction: "negative", trend: "none", label: "2 over your max" },
          {
            direction: "positive",
            trend: "none",
            label: "5 alcohol-free days",
          },
        ]}
      />,
    );
    const over = screen.getByText("2 over your max");
    const reached = screen.getByText("5 alcohol-free days");
    const detail = screen.getByText("4.5 L of beer");
    expect(over).toHaveAttribute("data-direction", "negative");
    expect(reached).toHaveAttribute("data-direction", "positive");
    expect(over.querySelector("svg")).toBeNull();
    expect(over.parentElement).toBe(detail.parentElement);
    expect(
      over.compareDocumentPosition(detail) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows badges without any detail, and nothing under the track without both", () => {
    const { container, rerender } = render(
      <ProgressBar
        label="Alcohol this week"
        value="0 of 7 max"
        fraction={0}
        badges={[
          { direction: "positive", trend: "none", label: "Alcohol-free week" },
        ]}
      />,
    );
    expect(screen.getByText("Alcohol-free week")).toBeInTheDocument();

    rerender(
      <ProgressBar label="Alcohol this week" value="0 of 7 max" fraction={0} />,
    );
    expect(screen.queryByText("Alcohol-free week")).not.toBeInTheDocument();
    expect(container.querySelector("p")).toBeNull();
  });

  it("keeps its badges out of the inline layout", () => {
    render(
      <ProgressBar
        label="Health"
        value="366 / 400"
        fraction={0.9}
        layout="inline"
        badges={[{ direction: "positive", trend: "none", label: "Hidden" }]}
      />,
    );
    expect(screen.queryByText("Hidden")).not.toBeInTheDocument();
  });
});

describe("ProgressBar breakdown", () => {
  const HEALTH = {
    title: "Health · last 30 days",
    rows: [
      { label: "Sleep", value: "78 / 100" },
      { label: "Alcohol", value: "68 / 100" },
    ],
  };

  function renderHealth(): HTMLElement {
    render(
      <ProgressBar
        label="Health"
        value="146 / 400"
        fraction={0.365}
        layout="inline"
        breakdown={HEALTH}
      />,
    );
    return screen.getByRole("group", { name: "Health" });
  }

  it("is a focusable group described by its hidden breakdown", () => {
    const group = renderHealth();
    const panel = screen.getByRole("tooltip", { hidden: true });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group).toHaveAttribute("aria-describedby", panel.id);
    expect(group).toHaveAttribute("data-breakdown", "closed");
    expect(panel).not.toBeVisible();
    expect(
      within(group).getByRole("progressbar", { name: "Health" }),
    ).toHaveAttribute("aria-valuenow", "37");
  });

  it("shows its rows on focus and hides them on blur", () => {
    const group = renderHealth();
    fireEvent.focus(group);
    const panel = screen.getByRole("tooltip");
    expect(panel).toBeVisible();
    expect(group).toHaveAttribute("data-breakdown", "open");
    expect(within(panel).getByText("Health · last 30 days")).toBeVisible();
    expect(
      within(panel)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Sleep", "Alcohol"]);
    expect(
      within(panel)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual(["78 / 100", "68 / 100"]);
    fireEvent.blur(group);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows its rows on hover and hides them when the pointer leaves", () => {
    const group = renderHealth();
    fireEvent.mouseEnter(group);
    expect(screen.getByRole("tooltip")).toBeVisible();
    fireEvent.mouseLeave(group);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("closes with Escape", () => {
    const group = renderHealth();
    fireEvent.focus(group);
    fireEvent.keyDown(group, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows a note without rows", () => {
    render(
      <ProgressBar
        label="Gym"
        value="0 / 100"
        fraction={null}
        placeholder="Not tracked yet"
        breakdown={{
          title: "Gym",
          rows: [],
          note: "No data source yet",
        }}
      />,
    );
    fireEvent.focus(screen.getByRole("group", { name: "Gym" }));
    const panel = screen.getByRole("tooltip");
    expect(within(panel).getByText("No data source yet")).toBeVisible();
    expect(within(panel).queryByRole("term")).not.toBeInTheDocument();
  });

  it("shows the detail of a row under its label, as a second definition", () => {
    render(
      <ProgressBar
        label="Learning"
        value="84 / 300"
        fraction={0.28}
        breakdown={{
          title: "Learning · last 30 days",
          rows: [
            {
              label: "English watching",
              value: "48 / 120",
              detail: "9 episodes in 30 days · 5 a week",
            },
            { label: "Reading", value: "24 / 120" },
          ],
        }}
      />,
    );
    fireEvent.focus(screen.getByRole("group", { name: "Learning" }));
    const panel = screen.getByRole("tooltip");

    expect(
      within(panel)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["English watching", "Reading"]);
    expect(
      within(panel)
        .getAllByRole("definition")
        .map((definition) => definition.textContent),
    ).toEqual(["48 / 120", "9 episodes in 30 days · 5 a week", "24 / 120"]);
    expect(
      within(panel).getByText("9 episodes in 30 days · 5 a week"),
    ).toBeVisible();
  });

  it("stays a plain bar without a breakdown", () => {
    const { container } = render(
      <ProgressBar label="Plain" value="27 %" fraction={0.27} />,
    );
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute("tabindex");
    expect(container.firstElementChild).not.toHaveAttribute("data-breakdown");
  });
});
