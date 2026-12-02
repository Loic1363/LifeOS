import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AreaMarker, MarkerShapeProvider } from "./AreaMarker/AreaMarker";
import { StackedAreaChart } from "./charts/StackedAreaChart";
import type {
  StackedAreaLayer,
  StackedAreaWeek,
} from "./charts/stacked-area-model";
import { MilestoneCard } from "./MilestoneCard/MilestoneCard";
import { KpiCard } from "./KpiCard/KpiCard";
import { RingGauge, ringShare } from "./RingGauge/RingGauge";

const ringStylesheets = import.meta.glob<string>(
  "./RingGauge/RingGauge.module.css",
  { query: "?raw", import: "default", eager: true },
);

function ringStylesheet(): string {
  const [stylesheet] = Object.values(ringStylesheets);
  if (stylesheet === undefined) {
    throw new Error("the ring stylesheet is missing");
  }
  return stylesheet;
}

const KEYFRAMES = /@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;

function arcOf(container: HTMLElement): Element {
  const arc = container.querySelectorAll("circle")[1];
  if (arc === undefined) {
    throw new Error("the ring has no arc");
  }
  return arc;
}

const LAYERS: readonly StackedAreaLayer[] = [
  { key: "health", label: "Health", area: "body" },
  { key: "social", label: "Social", area: "social" },
  { key: "learning", label: "Learning", area: "learning" },
];

const WEEKS: readonly StackedAreaWeek[] = [
  {
    date: new Date("2026-11-15T00:00:00"),
    label: "9 Nov – 15 Nov",
    values: [140, 120, 6],
  },
  {
    date: new Date("2026-11-22T00:00:00"),
    label: "16 Nov – 22 Nov",
    values: [150, 130, 7],
  },
  {
    date: new Date("2026-11-29T00:00:00"),
    label: "23 Nov – 29 Nov",
    values: [159, 140, 8],
  },
];

function renderChart(isolated: string | null = null) {
  return render(
    <StackedAreaChart
      title="Evolution score per week by pillar"
      summary="Three weeks of pillars"
      emptyMessage="No score history yet"
      layers={LAYERS}
      weeks={WEEKS}
      totalLabel="Total"
      isolated={isolated}
    />,
  );
}

const layerOf = (key: string): Element | null =>
  document.querySelector(`[data-layer="${key}"]`);

describe("StackedAreaChart", () => {
  it("draws one filled layer with its line per pillar, Health at the bottom, and the current total at the end", () => {
    renderChart();
    const chart = screen.getByRole("figure", {
      name: "Evolution score per week by pillar",
    });

    expect(
      [...chart.querySelectorAll("[data-layer]")].map((layer) => [
        layer.getAttribute("data-layer"),
        layer.getAttribute("data-area"),
        layer.querySelectorAll("path").length,
      ]),
    ).toEqual([
      ["health", "body", 2],
      ["social", "social", 2],
      ["learning", "learning", 2],
    ]);
    expect(within(chart).getByText("307")).toBeInTheDocument();
    expect(
      [...chart.querySelectorAll("text")].map((text) => text.textContent),
    ).toEqual(expect.arrayContaining(["100", "200", "300"]));
  });

  it("reads the last week on keyboard focus, then week by week with the arrows, with its total and each pillar", () => {
    renderChart();
    const reader = screen.getByRole("slider", {
      name: "Evolution score per week by pillar, week by week",
    });

    fireEvent.focus(reader);
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "23 Nov – 29 Nov: Total 307, Health 159, Social 140, Learning 8",
    );
    const tooltip = screen.getByText("23 Nov – 29 Nov").parentElement;
    expect(tooltip).toHaveTextContent(
      "23 Nov – 29 NovTotal 307Health159Social140Learning8",
    );

    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "16 Nov – 22 Nov: Total 287, Health 150, Social 130, Learning 7",
    );

    fireEvent.blur(reader);
    expect(screen.queryByText("16 Nov – 22 Nov")).toBeNull();
  });

  it("follows the pointer with the same reading", () => {
    renderChart();
    const reader = screen.getByRole("slider");

    fireEvent.pointerMove(reader, { clientX: 0 });
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "9 Nov – 15 Nov: Total 266, Health 140, Social 120, Learning 6",
    );
    expect(screen.getByText("9 Nov – 15 Nov")).toBeInTheDocument();

    fireEvent.pointerLeave(reader);
    expect(screen.queryByText("9 Nov – 15 Nov")).toBeNull();
  });

  it("dims every other layer while one pillar is isolated", () => {
    renderChart("social");

    expect(layerOf("social")).toHaveAttribute("data-dimmed", "false");
    expect(layerOf("health")).toHaveAttribute("data-dimmed", "true");
    expect(layerOf("learning")).toHaveAttribute("data-dimmed", "true");
  });

  it("dims nothing while no pillar is isolated", () => {
    renderChart();

    for (const key of ["health", "social", "learning"]) {
      expect(layerOf(key)).toHaveAttribute("data-dimmed", "false");
    }
  });

  it("says so when there is not enough history", () => {
    render(
      <StackedAreaChart
        title="Evolution score per week by pillar"
        summary="Nothing yet"
        emptyMessage="No score history yet"
        layers={LAYERS}
        weeks={WEEKS.slice(0, 1)}
        totalLabel="Total"
      />,
    );

    expect(screen.getByText("No score history yet")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

describe("RingGauge", () => {
  it("fills its share of the circle in its area color, with its text inside", () => {
    const { container } = render(
      <RingGauge fraction={0.398} area="body" text="40%" />,
    );
    const ring = container.firstElementChild as HTMLElement;

    expect(ring).toHaveAttribute("data-area", "body");
    expect(ring).toHaveAttribute("data-empty", "false");
    expect(arcOf(container)).toHaveAttribute("pathLength", "100");
    expect(arcOf(container)).toHaveAttribute("stroke-dashoffset", "60");
    expect(ring).toHaveTextContent("40%");
  });

  it.each([
    [0.34, "66"],
    [0.47, "53"],
    [0.03, "97"],
    [1, "0"],
    [null, "100"],
  ])("draws an arc of its share for %s", (fraction, offset) => {
    const { container } = render(
      <RingGauge fraction={fraction} area="social" text="" />,
    );

    expect(arcOf(container)).toHaveAttribute("stroke-dashoffset", offset);
  });

  it("leaves the arc length to the drawing: the stylesheet only animates from an empty ring", () => {
    const stylesheet = ringStylesheet();
    const outsideKeyframes = stylesheet.replaceAll(KEYFRAMES, "");

    expect(outsideKeyframes).not.toMatch(/stroke-dashoffset\s*:/);
    expect(stylesheet).toMatch(
      /@keyframes ring-fill\s*\{\s*from\s*\{\s*stroke-dashoffset:\s*100;\s*\}\s*\}/,
    );
    expect(stylesheet).not.toMatch(/stroke-dash[a-z]*:[^;]*var\(/);
  });

  it("holds the arc at the start of its fill while the first display of the day waits for its data, so it fills once", () => {
    expect(ringStylesheet()).toMatch(
      /\[data-entrance="wait"\] \.value\s*\{\s*transition: none;\s*animation: ring-fill[^;]*paused;/,
    );
  });

  it("keeps the share between 0 and 100 and is empty without a value", () => {
    expect(ringShare(1.4)).toBe(100);
    expect(ringShare(-0.2)).toBe(0);
    expect(ringShare(null)).toBe(0);
    expect(ringShare(Number.NaN)).toBe(0);

    const { container } = render(
      <RingGauge fraction={null} area="learning" text="–" />,
    );
    expect(container.firstElementChild).toHaveAttribute("data-empty", "true");
  });
});

describe("the shape of area markers", () => {
  it("is a square by default and a round dot inside a dot provider", () => {
    render(
      <>
        <AreaMarker area="body" label="Body" />
        <MarkerShapeProvider shape="dot">
          <AreaMarker area="sleep" label="Sleep" />
        </MarkerShapeProvider>
      </>,
    );

    expect(screen.getByRole("img", { name: "Body" })).toHaveAttribute(
      "data-shape",
      "square",
    );
    expect(screen.getByRole("img", { name: "Sleep" })).toHaveAttribute(
      "data-shape",
      "dot",
    );
  });
});

describe("MilestoneCard options", () => {
  const card = {
    label: "Next milestone",
    milestone: {
      marker: "body" as const,
      title: "Under 95 kg",
      fraction: 0.35,
      valueText: "4.7 kg to go",
      detail: "4.7 kg to go",
    },
    highlightsLabel: "Records",
    highlights: [{ key: "longest-run", title: "Longest run", value: "10 km" }],
    empty: "No milestone or record yet",
  };

  it("keeps the regular track and the separating line by default", () => {
    const { container } = render(<MilestoneCard {...card} />);

    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "data-thickness",
      "regular",
    );
    expect(
      screen.getByRole("progressbar").firstElementChild,
    ).not.toHaveAttribute("data-area");
    expect(container.firstElementChild).toHaveAttribute(
      "data-separated",
      "true",
    );
  });

  it("draws a thick track in the color of its marker and drops the separating line when asked", () => {
    const { container } = render(
      <MilestoneCard {...card} track="thick" separated={false} />,
    );

    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "data-thickness",
      "thick",
    );
    expect(screen.getByRole("progressbar").firstElementChild).toHaveAttribute(
      "data-area",
      "body",
    );
    expect(container.firstElementChild).toHaveAttribute(
      "data-separated",
      "false",
    );
  });
});

describe("the compact density of a key figure", () => {
  const FIGURE = {
    label: "Weight",
    marker: "body" as const,
    value: "101",
    unit: "kg",
    delta: {
      label: "0.4 kg",
      direction: "positive" as const,
      trend: "down" as const,
    },
    comparison: "this week",
    note: "1 of 5 alcohol-free days",
    surface: "plain" as const,
  };

  it("sets the change at the small body size inside a compact figure", () => {
    const { container } = render(<KpiCard {...FIGURE} density="compact" />);

    expect(container.querySelector("article")).toHaveAttribute(
      "data-density",
      "compact",
    );
    expect(container.querySelector('[data-delta="text"]')).toHaveAttribute(
      "data-size",
      "body",
    );
    expect(screen.getByText("1 of 5 alcohol-free days")).toBeInTheDocument();
  });

  it("leaves a plain figure as it was when no density is given", () => {
    const { container } = render(<KpiCard {...FIGURE} />);

    expect(container.querySelector("article")).not.toHaveAttribute(
      "data-density",
    );
    expect(container.querySelector('[data-delta="text"]')).toHaveAttribute(
      "data-size",
      "md",
    );
  });
});
