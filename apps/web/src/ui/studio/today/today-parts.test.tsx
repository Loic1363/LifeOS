import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { toolsOf } from "../../../language";
import { studioTodayMotionMs, studioTodaySizesPx } from "../../../style";
import {
  ConcentricRings,
  ringGeometryOf,
  ringStrokeOf,
} from "./ConcentricRings";
import { confettiPieces } from "./ConfettiBurst";
import { countedFigureOf, countedTextAt } from "./counted-figure";
import { GreetingIcon } from "./GreetingIcon";
import { drawnLinesOf, RouteOverlay } from "./RouteOverlay";
import { barShareOf, StudioWeekBars } from "./StudioWeekBars";
import { TodaySparkline } from "./TodaySparkline";
import {
  framesOf,
  timingOf,
  TODAY_ENTRANCE_MILLISECONDS,
} from "./today-motion";

const english = toolsOf("en");
const french = toolsOf("fr");

describe("the counted figure", () => {
  it("counts a figure up with its decimals and grouping, keeping the words around it", () => {
    const steps = countedFigureOf("8,412", english);
    expect(steps).toMatchObject({ value: 8412, decimals: 0, grouped: true });
    expect(steps === null ? "" : countedTextAt(steps, 0.5, english)).toBe(
      "4,206",
    );
    const weight = countedFigureOf("84.4", english);
    expect(weight === null ? "" : countedTextAt(weight, 0.5, english)).toBe(
      "42.2",
    );
    expect(weight === null ? "" : countedTextAt(weight, 1, english)).toBe(
      "84.4",
    );
    const french84 = countedFigureOf("84,4", french);
    expect(french84 === null ? "" : countedTextAt(french84, 0.5, french)).toBe(
      "42,2",
    );
    const frenchSteps = countedFigureOf("8\u202f412", french);
    expect(
      frenchSteps === null ? "" : countedTextAt(frenchSteps, 1, french),
    ).toBe("8\u202f412");
    const share = countedFigureOf("+38 in 30 days", english);
    expect(share?.before).toBe("+");
  });

  it("leaves a text without a figure alone", () => {
    expect(countedFigureOf("–", english)).toBeNull();
  });
});

describe("the motion of Today", () => {
  it("raises the sections one after another, 80 ms apart", () => {
    expect(timingOf("rise", { order: 0, start: 0, span: 1 }).delay).toBe(0);
    expect(timingOf("rise", { order: 3, start: 0, span: 1 }).delay).toBe(240);
    expect(framesOf("rise", 0)[0]).toMatchObject({ opacity: 0 });
  });

  it("draws each line of the route in its share of the whole drawing", () => {
    const timing = timingOf("draw", { order: 0, start: 0.25, span: 0.5 });
    expect(timing.duration).toBe(studioTodayMotionMs.routeDraw / 2);
    expect(timing.delay).toBe(
      studioTodayMotionMs.routeDelay + studioTodayMotionMs.routeDraw / 4,
    );
    expect(timing.easing).toBe("linear");
  });

  it("fills a ring from empty, the next one a step later", () => {
    expect(framesOf("fill", 120)[0]).toEqual({ strokeDashoffset: "120" });
    const first = timingOf("fill", { order: 0, start: 0, span: 1 }).delay;
    const second = timingOf("fill", { order: 1, start: 0, span: 1 }).delay;
    expect(Number(second) - Number(first)).toBe(studioTodayMotionMs.ringStep);
  });

  it("lasts as long as its longest part", () => {
    expect(TODAY_ENTRANCE_MILLISECONDS).toBe(
      studioTodayMotionMs.routeDelay + studioTodayMotionMs.routeDraw,
    );
  });
});

describe("ConcentricRings", () => {
  const rings = [
    { key: "health", area: "body" as const, fraction: 0.5 },
    { key: "social", area: "social" as const, fraction: 1 },
    { key: "learning", area: "learning" as const, fraction: null },
  ];

  it("nests the rings inside each other, each filled to its share", () => {
    const [outer, middle, inner] = ringGeometryOf(rings, 300);
    const stroke = ringStrokeOf(300);
    expect(outer?.radius).toBe(150 - stroke / 2);
    expect((outer?.radius ?? 0) - (middle?.radius ?? 0)).toBe(
      stroke + studioTodaySizesPx.ringGap,
    );
    expect(outer?.offset).toBeCloseTo((outer?.length ?? 0) / 2);
    expect(middle?.offset).toBe(0);
    expect(inner?.offset).toBeNull();
  });

  it("keeps the stroke between its least and its most", () => {
    expect(ringStrokeOf(100)).toBe(studioTodaySizesPx.ringStrokeLeast);
    expect(ringStrokeOf(2000)).toBe(studioTodaySizesPx.ringStrokeMost);
  });

  it("draws an arc in the colour of each tracked pillar, with the score at the centre", () => {
    const { container } = render(
      <ConcentricRings
        rings={rings}
        size={300}
        summary="Evolution score 520 out of 1000."
        figure="520"
        line="Level 5 · +38 in 30 days"
        plays={false}
      />,
    );
    expect(
      screen.getByRole("figure", { name: /520 out of 1000/ }),
    ).toBeTruthy();
    expect(
      [...container.querySelectorAll('[data-part="ring-arc"]')].map((arc) =>
        arc.getAttribute("data-area"),
      ),
    ).toEqual(["body", "social"]);
    expect(container.textContent).toContain("Level 5 · +38 in 30 days");
  });
});

describe("StudioWeekBars", () => {
  it("draws one bar a day, the day shown brightest", () => {
    const bars = ["Mon", "Tue", "Wed"].map((label, index) => ({
      key: label,
      label,
      text: `${label}, ${String(index)} km`,
      value: index * 10,
      highlighted: index === 2,
    }));
    render(<StudioWeekBars label="Week 52" bars={bars} plays={false} />);
    const days = screen.getAllByRole("listitem");
    expect(days.map((day) => day.getAttribute("data-highlighted"))).toEqual([
      "false",
      "false",
      "true",
    ]);
    expect(barShareOf(10, 20)).toBe(0.5);
    expect(barShareOf(0, 0)).toBe(0);
  });
});

describe("GreetingIcon and TodaySparkline", () => {
  it("draws one outline icon per period, hidden from screen readers", () => {
    for (const period of [
      "morning",
      "afternoon",
      "evening",
      "night",
    ] as const) {
      const { container, unmount } = render(<GreetingIcon period={period} />);
      const icon = container.querySelector("svg");
      expect(icon?.getAttribute("data-period")).toBe(period);
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      unmount();
    }
  });

  it("draws a sparkline from two values on", () => {
    const { container, rerender } = render(<TodaySparkline values={[1]} />);
    expect(container.querySelector("svg")).toBeNull();
    rerender(<TodaySparkline values={[1, 3, 2]} />);
    expect(
      container.querySelector('[data-part="sparkline"] path'),
    ).not.toBeNull();
  });
});

describe("RouteOverlay", () => {
  const project = ({
    latitude,
    longitude,
  }: {
    latitude: number;
    longitude: number;
  }) => ({
    x: longitude * 10,
    y: -latitude * 10,
  });
  const lines = [
    [
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 3 },
    ],
    [
      { latitude: 0, longitude: 3 },
      { latitude: 0, longitude: 4 },
    ],
  ];

  it("cuts the drawing of the route by the length of each line", () => {
    expect(
      drawnLinesOf(lines, project).map(({ start, span }) => [start, span]),
    ).toEqual([
      [0, 0.75],
      [0.75, 0.25],
    ]);
  });

  it("draws the route, one marker per place and the home marker", () => {
    const { container } = render(
      <RouteOverlay
        lines={lines}
        places={[
          { key: "home", latitude: 0, longitude: 0, name: "Home", home: true },
          { key: "depot", latitude: 0, longitude: 3, name: null, home: false },
        ]}
        project={project}
        plays={false}
      />,
    );
    expect(container.querySelectorAll('[data-part="route"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="place"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-part="home"]')).toHaveLength(1);
    expect(
      [...container.querySelectorAll('[data-part="place-name"]')].map(
        (name) => [name.textContent, name.getAttribute("text-anchor")],
      ),
    ).toEqual([["Home", "start"]]);
  });
});

describe("confettiPieces", () => {
  it("sends every piece away in the colours of the areas given", () => {
    const pieces = confettiPieces(["body", "sleep"], () => 0.5);
    expect(pieces.length).toBeGreaterThan(10);
    expect(new Set(pieces.map((piece) => piece.area))).toEqual(
      new Set(["body", "sleep"]),
    );
    expect(
      pieces.every(
        (piece) => piece.duration >= studioTodayMotionMs.confettiLeast,
      ),
    ).toBe(true);
  });
});
