import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../../test/css-rules";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import {
  arcDashOf,
  placedArcsOf,
  RING_RADIUS,
  StageRing,
  type RingArc,
} from "./StageRing";
import ringStyles from "./StageRing.module.css?raw";
import { StageRows, type StageRow } from "./StageRows";
import rowStyles from "./StageRows.module.css?raw";

const ARCS: readonly RingArc[] = [
  ["deep", 20, "Deep", "1 h 30 min", "20%"],
  ["rem", 25, "REM", "1 h 52 min", "25%"],
  ["light", 50, "Light", "3 h 45 min", "50%"],
  ["awake", 5, "Awake", "22 min", "5%"],
].map(([stage, share, title, valueText, shareText]) => ({
  stage: stage as RingArc["stage"],
  share: Number(share),
  title: String(title),
  valueText: String(valueText),
  shareText: String(shareText),
  spoken: `${String(title)} ${String(valueText)} (${String(shareText)})`,
}));

const ring = (replayKey = "2026-11-18", arcs = ARCS) => (
  <StageRing
    title="Deep sleep last night"
    label="Stages of the night"
    arcs={arcs}
    slots={[
      { value: "1", unit: "h" },
      { value: "30", unit: "" },
    ]}
    note="deep · 20%"
    box={{
      lead: "Last 30 nights",
      value: "Avg 1 h 24 min · 29 n",
      detail: "Longest 1 h 50 min, Tue 3 Nov · Shortest 58 min, Fri 6 Nov",
    }}
    best="Best in 9 nights"
    line="20% of the night"
    replayKey={replayKey}
  />
);

const ROWS: readonly StageRow[] = [
  {
    key: "rem",
    stage: "rem",
    label: "REM",
    value: "1 h 41",
    share: "20%",
    versus: { text: "+1 vs 30 n", tone: "better" },
    best: "best in 9 nights",
    box: {
      lead: "Last 30 nights",
      value: "Avg 1 h 35 min · 30 n",
      detail: "Longest 2 h, Tue 3 Nov · Shortest 1 h, Fri 6 Nov",
    },
    barsLabel: "REM, last 7 nights",
    bars: [3000, 6000, null, 4500, 3000, 3000, 6000].map((seconds, index) => ({
      key: `night-${String(index)}`,
      title: `Night ${String(index)}`,
      seconds,
      valueText:
        seconds === null ? "Not recorded" : `${String(seconds / 60)} min`,
      current: index === 6,
    })),
  },
  {
    key: "light",
    stage: "light",
    label: "Light",
    value: "4 h 57",
    share: "60%",
    versus: { text: "+2 vs 30 n", tone: "plain" },
    best: undefined,
    box: undefined,
    barsLabel: "Light, last 7 nights",
    bars: [],
  },
  {
    key: "awake",
    stage: "awake",
    label: "Awake",
    value: "14 min",
    share: "3%",
    versus: { text: "+1 vs 30 n", tone: "worse" },
    best: undefined,
    box: undefined,
    barsLabel: "Awake, last 7 nights",
    bars: [],
  },
];

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

interface AnimateCall {
  readonly part: string | undefined;
  readonly keyframes: Keyframe[];
  readonly options: KeyframeAnimationOptions;
}

let calls: AnimateCall[] = [];
let original: PropertyDescriptor | undefined;

function fakeAnimate(
  this: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation {
  calls.push({
    part: this.getAttribute("data-part") ?? undefined,
    keyframes,
    options,
  });
  return { cancel: () => undefined } as unknown as Animation;
}

beforeEach(() => {
  calls = [];
  original = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    writable: true,
    value: fakeAnimate,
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

const MOTION = "(prefers-reduced-motion: no-preference)";

function expectMotionOnlyWithoutReducedMotion(rules: readonly CssRule[]): void {
  const moving = rules.filter(({ body }) =>
    /(^|;)\s*(transition|animation)\b/.test(body),
  );
  expect(moving.length).toBeGreaterThan(0);
  for (const rule of moving) {
    expect(
      rule.media.some((query) => query.includes(MOTION)),
      rule.selector,
    ).toBe(true);
  }
}

describe("the ring of the night", () => {
  it("places the arcs in order clockwise from the top, each by its share, with a small gap between them", () => {
    const placed = placedArcsOf(ARCS);
    const circumference = 2 * Math.PI * RING_RADIUS;

    expect(
      placed.map(({ stage, start, length }) => [stage, start, length]),
    ).toEqual([
      ["deep", 0, 0.2],
      ["rem", 0.2, 0.25],
      ["light", 0.45, 0.5],
      ["awake", 0.95, 0.05],
    ]);
    const deep = placed[0];
    if (deep !== undefined) {
      expect(arcDashOf(deep).dash).toBeCloseTo(0.2 * circumference - 2, 6);
      expect(arcDashOf(deep).offset).toBe(-1);
    }
  });

  it("draws one arc a stage in its colour, deep thicker, and leaves out a stage with no time", () => {
    render(
      ring("night", [...ARCS.slice(0, 3), { ...ARCS[3], share: 0 } as RingArc]),
    );
    const arcs = partsNamed("ring-arc");

    expect(arcs.map((arc) => arc.dataset["stage"])).toEqual([
      "deep",
      "rem",
      "light",
    ]);
    expect(arcs.map((arc) => arc.style.getPropertyValue("--width"))).toEqual([
      "16px",
      "10px",
      "10px",
    ]);
    expect(
      rulesOf(ringStyles).find(
        ({ selector }) => selector === '.arc[data-stage="rem"]',
      )?.body,
    ).toContain("stroke: var(--studio-color-stage-rem)");
  });

  it("gives the deep sleep in the centre, the best in green and the share of the night beside it, and the records in the box of the figure", () => {
    render(ring());

    expect(partsNamed("ring-figure")[0]?.textContent).toBe("1 h 30");
    expect(partsNamed("ring-note")[0]?.textContent).toBe("deep · 20%");
    expect(partsNamed("ring-best")[0]?.textContent).toBe("▲ Best in 9 nights");
    expect(partsNamed("ring-line")[0]?.textContent).toBe("20% of the night");
    expect(document.body).toHaveTextContent(
      "Last 30 nights · Avg 1 h 24 min · 29 n · Longest 1 h 50 min, Tue 3 Nov · Shortest 58 min, Fri 6 Nov",
    );
    const rules = rulesOf(ringStyles);
    expect(rules.find(({ selector }) => selector === ".best")?.body).toContain(
      "var(--studio-color-green)",
    );
  });

  it("thickens an arc and gives its stage, duration and share in a box on hover, focus or tap", () => {
    render(ring());
    const [deep, rem] = partsNamed("ring-arc");

    if (rem !== undefined) {
      fireEvent.pointerEnter(rem);
    }
    expect(rem).toHaveAttribute("data-active", "true");
    expect(screen.getByText("1 h 52 min")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    if (rem !== undefined) {
      fireEvent.pointerLeave(rem, { pointerType: "mouse" });
    }
    expect(screen.queryByText("1 h 52 min")).toBeNull();

    if (deep !== undefined) {
      fireEvent.focus(deep);
    }
    expect(deep).toHaveAccessibleName("Deep 1 h 30 min (20%)");
    expect(screen.getByText("1 h 30 min")).toBeInTheDocument();
    if (deep !== undefined) {
      fireEvent.blur(deep);
      fireEvent.pointerDown(deep, { pointerType: "touch" });
      fireEvent.pointerLeave(deep, { pointerType: "touch" });
    }
    expect(screen.getByText("1 h 30 min")).toBeInTheDocument();
    expect(
      rulesOf(ringStyles).find(
        ({ selector }) => selector === '.arc[data-active="true"]',
      )?.body,
    ).toContain("calc(var(--width) + var(--studio-size-ring-grow))");
  });

  it("draws the arcs one after another, 1 s each and 200 ms apart, again when another night is chosen, and at once with reduced motion", () => {
    const { rerender, unmount } = render(ring("a"));
    const arcs = calls.filter(({ part }) => part === "ring-arc");

    expect(arcs.map(({ options }) => options.delay)).toEqual([
      0, 200, 400, 600,
    ]);
    expect(arcs[0]?.options).toMatchObject({
      duration: 1000,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      fill: "backwards",
    });
    expect(String(arcs[0]?.keyframes[0]?.["strokeDasharray"])).toMatch(/^0 /);
    rerender(ring("a"));
    expect(calls.filter(({ part }) => part === "ring-arc")).toHaveLength(4);
    rerender(ring("b"));
    expect(calls.filter(({ part }) => part === "ring-arc")).toHaveLength(8);
    unmount();

    calls = [];
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    render(ring("c"));
    expect(calls).toEqual([]);
    expectMotionOnlyWithoutReducedMotion(rulesOf(ringStyles));
  });
});

describe("the rows of REM, light and awake", () => {
  it("give the label, the value in large figures and one line with the share, the difference in its tone and the best", () => {
    render(<StageRows rows={ROWS} replayKey="night" />);

    expect(
      partsNamed("stage-row").map(
        (row) =>
          row.querySelector('[data-part="figure-box"]')?.textContent ??
          row.textContent,
      ),
    ).toEqual([
      "REM1 h 4120% · +1 vs 30 n · best in 9 nights",
      "Light4 h 5760% · +2 vs 30 n",
      "Awake14 min3% · +1 vs 30 n",
    ]);
    expect(
      partsNamed("stage-versus").map((each) => each.dataset["tone"]),
    ).toEqual(["better", "plain", "worse"]);
    const rules = rulesOf(rowStyles);
    expect(
      rules.find(({ selector }) =>
        selector.includes('.versus[data-tone="worse"]'),
      )?.body,
    ).toContain("var(--studio-color-coral-text)");
    expect(
      rules.find(({ selector }) =>
        selector.includes('.versus[data-tone="better"]'),
      )?.body,
    ).toContain("var(--studio-color-green)");
  });

  it("keep the 30-night average, the longest and the shortest night in the box of the row", () => {
    render(<StageRows rows={ROWS} replayKey="night" />);
    const boxed = partsNamed("figure-box")[0];

    expect(document.body).toHaveTextContent(
      "Last 30 nights · Avg 1 h 35 min · 30 n · Longest 2 h, Tue 3 Nov · Shortest 1 h, Fri 6 Nov",
    );
    if (boxed !== undefined) {
      fireEvent.focus(boxed);
    }
    expect(screen.getByText("Avg 1 h 35 min · 30 n")).toBeVisible();
    const anchor = partsNamed("box-end")[0];
    expect(anchor?.firstElementChild).toHaveAttribute("data-align", "end");
    if (boxed !== undefined) {
      fireEvent.blur(boxed);
      fireEvent.pointerDown(boxed, { pointerType: "touch" });
      fireEvent.pointerLeave(boxed, { pointerType: "touch" });
    }
    expect(screen.getByText("Avg 1 h 35 min · 30 n")).toBeVisible();
    if (boxed !== undefined) {
      fireEvent.pointerLeave(boxed, { pointerType: "mouse" });
    }
    expect(screen.queryByText("Avg 1 h 35 min · 30 n")).toBeNull();
  });

  it("draw the last 7 nights as small bars, the night shown in full colour and the others at 45 %, a night not recorded empty", () => {
    render(<StageRows rows={ROWS} replayKey="night" />);
    const bars = partsNamed("mini-bar");

    expect(bars).toHaveLength(6);
    expect(bars.map((bar) => bar.style.getPropertyValue("--share"))).toEqual([
      "0.5",
      "1",
      "0.75",
      "0.5",
      "0.5",
      "1",
    ]);
    expect(bars.map((bar) => bar.dataset["current"])).toEqual([
      "false",
      "false",
      "false",
      "false",
      "false",
      "true",
    ]);
    const rules = rulesOf(rowStyles);
    expect(rules.find(({ selector }) => selector === ".bar")?.body).toContain(
      "opacity: var(--studio-factor-mini-past)",
    );
    expect(
      rules.find(({ selector }) =>
        selector.startsWith('.mini[data-pointing="true"] .slot:not'),
      )?.body,
    ).toContain("var(--studio-factor-bar-faded)");
  });

  it("give the date and minutes of a bar in its box and dim the others, and grow the bars 40 ms apart", () => {
    render(<StageRows rows={ROWS} replayKey="night" />);
    const reader = screen.getByRole("slider", {
      name: "REM, last 7 nights, day by day",
    });

    expect(
      calls
        .filter(({ part }) => part === "mini-bar")
        .map(({ options }) => options.delay),
    ).toEqual([0, 40, 120, 160, 200, 240]);
    fireEvent.focus(reader);
    expect(reader).toHaveAttribute("aria-valuetext", "Night 6: 100 min");
    fireEvent.keyDown(reader, { key: "Home" });
    expect(screen.getByText("Night 0")).toBeInTheDocument();
    expect(partsNamed("mini-bars")[0]).toHaveAttribute("data-pointing", "true");
    expectMotionOnlyWithoutReducedMotion(rulesOf(rowStyles));
  });
});
