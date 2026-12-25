import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../../test/css-rules";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import marks from "../chart-marks.module.css";
import markStyles from "../chart-marks.module.css?raw";
import { BarList, type ListBar } from "./BarList";
import listStyles from "./BarList.module.css?raw";
import { RoundedBars, roundedBarWidth, type RoundedBar } from "./RoundedBars";
import barStyles from "./RoundedBars.module.css?raw";
import { growthFrames, growthTiming } from "./use-bar-growth";

function bar(index: number, overrides: Partial<RoundedBar> = {}): RoundedBar {
  return {
    key: `night-${String(index)}`,
    title: `Night ${String(index)}`,
    value: 7 + index / 10,
    mark: "sleep-two",
    valueLabel: (7 + index / 10).toFixed(1),
    label: String(index + 1),
    strong: false,
    valueText: `${(7 + index / 10).toFixed(1)} h`,
    detail: "score 70",
    ...overrides,
  };
}

const BARS: readonly RoundedBar[] = [
  bar(0, { mark: "sleep-one", detail: "score 47" }),
  bar(1, { mark: "zero", detail: "no score" }),
  bar(2, {
    value: null,
    mark: "missing",
    valueLabel: "",
    valueText: "Not recorded",
    detail: undefined,
  }),
  bar(3, { mark: "sleep-four", value: 12, detail: "score 92" }),
  bar(4, { mark: "sleep-three", strong: true, detail: "score 85" }),
];

const WEEKS: readonly ListBar[] = [
  {
    key: "W47",
    label: "W47",
    value: 64,
    valueLabel: "64",
    current: false,
    title: "W47",
    valueText: "avg score 64",
  },
  {
    key: "W48",
    label: "W48",
    value: null,
    valueLabel: "–",
    current: false,
    title: "W48",
    valueText: "No score",
  },
  {
    key: "W49",
    label: "W49",
    value: 81,
    valueLabel: "81",
    current: true,
    title: "W49 · in progress",
    valueText: "avg score 81",
  },
];

function renderBars(
  goal?: { value: number; label: string },
  replayKey = "2026-11-18",
): ReturnType<typeof render> {
  return render(
    <RoundedBars
      title="Hours and score per night"
      summary="Five nights."
      bars={BARS}
      scaleTop={10}
      goal={goal}
      replayKey={replayKey}
      emptyMessage="Not enough nights"
    />,
  );
}

function renderWeeks(replayKey = "2026-11-18"): ReturnType<typeof render> {
  return render(
    <BarList
      title="Score per week"
      summary="Three weeks."
      rows={WEEKS}
      scaleTop={100}
      replayKey={replayKey}
      emptyMessage="Not enough weeks"
    />,
  );
}

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const slots = (): HTMLElement[] => partsNamed("bar-slot");

interface AnimateCall {
  readonly element: Element;
  readonly keyframes: Keyframe[];
  readonly options: KeyframeAnimationOptions;
}

let calls: AnimateCall[] = [];
let original: PropertyDescriptor | undefined;

beforeEach(() => {
  calls = [];
  original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    writable: true,
    value: function animate(
      this: Element,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ): Animation {
      calls.push({ element: this, keyframes, options });
      return { cancel: () => undefined } as unknown as Animation;
    },
  });
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

afterEach(() => {
  if (original === undefined) {
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
  } else {
    Object.defineProperty(HTMLElement.prototype, "animate", original);
  }
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the bars of hours and score", () => {
  it("colour each bar with the mark of its score, as the squares of the matrix", () => {
    renderBars();
    const bars = partsNamed("rounded-bar");

    expect(bars.map((each) => each.dataset["mark"])).toEqual([
      "sleep-one",
      "zero",
      "sleep-four",
      "sleep-three",
    ]);
    for (const each of bars) {
      expect(each.classList.contains(marks["mark"] ?? "")).toBe(true);
    }
    const sleepMarks = rulesOf(markStyles).filter(({ selector }) =>
      /data-mark="(sleep-|zero|missing)/.test(selector),
    );
    expect(sleepMarks.map(({ body }) => body.replace(/\s+/g, " "))).toEqual(
      expect.arrayContaining([
        expect.stringContaining("var(--studio-color-matrix-sleep-one)"),
        expect.stringContaining("var(--studio-color-matrix-sleep-four)"),
        expect.stringContaining("var(--studio-color-matrix-zero)"),
        expect.stringContaining("var(--studio-color-matrix-missing)"),
      ]),
    );
  });

  it("set the height of each bar on a scale of 0 to 10 hours, a longer night at the top", () => {
    renderBars();

    expect(
      partsNamed("rounded-bar").map((each) =>
        each.style.getPropertyValue("--share"),
      ),
    ).toEqual(["0.7", "0.71", "1", "0.74"]);
  });

  it("leave an outlined empty slot and no bar for a night not recorded, its day still on the baseline", () => {
    renderBars();
    const slot = slots()[2];

    expect(slot?.querySelector('[data-part="rounded-bar"]')).toBeNull();
    expect(
      slot
        ?.querySelector('[data-part="empty-slot"]')
        ?.getAttribute("data-mark"),
    ).toBe("missing");
    expect(slot?.querySelector('[data-part="bar-value"]')?.textContent).toBe(
      "\u00a0",
    );
    expect(slot?.querySelector('[data-part="bar-label"]')?.textContent).toBe(
      "3",
    );
  });

  it("put the hours and the day under each bar, the last night in bold", () => {
    renderBars();

    expect(
      slots().map((slot) => [
        slot.querySelector('[data-part="bar-value"]')?.textContent,
        slot.querySelector('[data-part="bar-label"]')?.textContent,
        slot
          .querySelector('[data-part="bar-label"]')
          ?.getAttribute("data-strong"),
      ]),
    ).toEqual([
      ["7.0", "1", "false"],
      ["7.1", "2", "false"],
      ["\u00a0", "3", "false"],
      ["7.3", "4", "false"],
      ["7.4", "5", "true"],
    ]);
  });

  it("draw the goal as a dashed line at its height, labelled at its right end, and no line without a goal", () => {
    const { unmount } = renderBars({ value: 8, label: "8 h" });
    const line = partsNamed("goal-line")[0];

    expect(line?.style.getPropertyValue("--goal")).toBe("0.8");
    expect(partsNamed("goal-label")[0]?.textContent).toBe("8 h");
    expect(
      partsNamed("rounded-bars")[0]?.style.getPropertyValue("--goal-room"),
    ).toBe("36px");
    const rules = rulesOf(barStyles);
    expect(rules.find(({ selector }) => selector === ".goal")?.body).toMatch(
      /dashed/,
    );
    expect(
      rules.find(({ selector }) => selector === ".goalLabel")?.body,
    ).toContain("left: 100%");
    unmount();

    renderBars();
    expect(partsNamed("goal-line")).toHaveLength(0);
    expect(
      partsNamed("rounded-bars")[0]?.style.getPropertyValue("--goal-room"),
    ).toBe("0px");
  });

  it("keep bars about 24 px wide, narrower only when the slots are", () => {
    expect(roundedBarWidth(40)).toBe(24);
    expect(roundedBarWidth(20)).toBe(18);
  });

  it("write the hours smaller only when the slots are narrow", () => {
    renderBars();

    expect(partsNamed("rounded-bars")[0]).toHaveAttribute(
      "data-narrow",
      "false",
    );
    expect(
      rulesOf(barStyles).find(
        ({ selector }) => selector === '.bars[data-narrow="true"] .value',
      )?.body,
    ).toContain("font: var(--studio-text-bar-value-small)");
  });

  it("show the box of a night and fade the others while it is pointed at, from the keyboard", () => {
    renderBars();
    const reader = screen.getByRole("slider", {
      name: "Hours and score per night, day by day",
    });

    fireEvent.focus(reader);
    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Night 4: 7.4 h · score 85",
    );
    fireEvent.keyDown(reader, { key: "Home" });

    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "Night 0: 7.0 h · score 47",
    );
    expect(screen.getByText("Night 0")).toBeInTheDocument();
    expect(screen.getByText("score 47")).toBeInTheDocument();
    expect(partsNamed("rounded-bars")[0]).toHaveAttribute(
      "data-pointing",
      "true",
    );
    expect(slots().map((slot) => slot.dataset["active"])).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
    ]);
    fireEvent.keyDown(reader, { key: "ArrowRight" });
    fireEvent.keyDown(reader, { key: "ArrowRight" });
    expect(reader).toHaveAttribute("aria-valuetext", "Night 2: Not recorded");

    fireEvent.blur(reader);
    expect(partsNamed("rounded-bars")[0]).toHaveAttribute(
      "data-pointing",
      "false",
    );
  });

  it("keep the box of a tapped bar when the finger leaves", () => {
    renderBars();
    const reader = screen.getByRole("slider", {
      name: "Hours and score per night, day by day",
    });

    fireEvent.pointerDown(reader, { pointerType: "touch", clientX: 0 });
    fireEvent.pointerLeave(reader, { pointerType: "touch" });

    expect(screen.getByText("Night 0")).toBeInTheDocument();
    fireEvent.pointerLeave(reader, { pointerType: "mouse" });
    expect(screen.queryByText("Night 0")).toBeNull();
  });

  it("fade the other bars to 40 %, the fade waiting for no reduced motion", () => {
    const rules = rulesOf(barStyles);

    expect(
      rules.find(
        ({ selector }) =>
          selector ===
          '.bars[data-pointing="true"] .slot:not([data-active="true"]) .bar',
      )?.body,
    ).toContain("opacity: var(--studio-factor-bar-faded)");
    expectStillWithReducedMotion(rules);
  });
});

describe("the list of weeks", () => {
  it("draws each week as a bar on a track, its width the score on a scale of 0 to 100", () => {
    renderWeeks();
    const rows = partsNamed("list-row");

    expect(
      rows.map((row) => [
        row.textContent,
        row
          .querySelector<HTMLElement>('[data-part="list-bar"]')
          ?.style.getPropertyValue("--share") ?? null,
        row.dataset["current"],
      ]),
    ).toEqual([
      ["W4764", "0.64", "false"],
      ["W48–", null, "false"],
      ["W4981", "0.81", "true"],
    ]);
    const rules = rulesOf(listStyles);
    expect(rules.find(({ selector }) => selector === ".bar")?.body).toContain(
      "background: var(--studio-color-week-bars-past)",
    );
    expect(
      rules.find(
        ({ selector }) => selector === '.row[data-current="true"] .bar',
      )?.body,
    ).toContain("background: var(--studio-color-week-bars-current)");
    expect(rules.find(({ selector }) => selector === ".rows")?.body).toContain(
      "justify-content: space-between",
    );
  });

  it("says in progress only in the box of the current week", () => {
    renderWeeks();
    const reader = screen.getByRole("slider", {
      name: "Score per week, week by week",
    });

    expect(document.body).not.toHaveTextContent("in progress");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "End" });

    expect(reader).toHaveAttribute(
      "aria-valuetext",
      "W49 · in progress: avg score 81",
    );
    expect(screen.getByText("W49 · in progress")).toBeInTheDocument();
    expect(partsNamed("bar-list")[0]).toHaveAttribute("data-pointing", "true");
    expect(partsNamed("list-row").map((row) => row.dataset["active"])).toEqual([
      "false",
      "false",
      "true",
    ]);
    fireEvent.keyDown(reader, { key: "Home" });
    expect(reader).toHaveAttribute("aria-valuetext", "W47: avg score 64");
  });

  it("fades the other weeks to 40 %, the fade waiting for no reduced motion", () => {
    const rules = rulesOf(listStyles);

    expect(
      rules.find(
        ({ selector }) =>
          selector ===
          '.rows[data-pointing="true"] .row:not([data-active="true"]) .track',
      )?.body,
    ).toContain("opacity: var(--studio-factor-bar-faded)");
    expectStillWithReducedMotion(rules);
  });
});

describe("the growth of the bars", () => {
  it("grows the nights from the baseline one after another, 700 ms each, 35 ms apart", () => {
    renderBars();

    expect(calls.map(({ options }) => options.delay)).toEqual([
      0, 35, 105, 140,
    ]);
    expect(calls[0]?.keyframes).toEqual([
      { clipPath: "inset(100% 0 0 0 round 6px)" },
      { clipPath: "inset(0 round 6px)" },
    ]);
    expect(calls[0]?.options).toEqual({
      duration: 700,
      delay: 0,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      fill: "backwards",
    });
  });

  it("grows the weeks from the left, 60 ms apart", () => {
    renderWeeks();

    expect(calls.map(({ options }) => options.delay)).toEqual([0, 120]);
    expect(calls[0]?.keyframes).toEqual(growthFrames("left", 4));
  });

  it("grows again when another night is chosen, and not on another render", () => {
    const { rerender } = renderBars(undefined, "2026-11-18");
    const first = calls.length;

    rerender(
      <RoundedBars
        title="Hours and score per night"
        summary="Five nights."
        bars={BARS}
        scaleTop={10}
        replayKey="2026-11-18"
        emptyMessage="Not enough nights"
      />,
    );
    expect(calls).toHaveLength(first);

    rerender(
      <RoundedBars
        title="Hours and score per night"
        summary="Five nights."
        bars={BARS}
        scaleTop={10}
        replayKey="2026-11-12"
        emptyMessage="Not enough nights"
      />,
    );
    expect(calls).toHaveLength(2 * first);
  });

  it("moves nothing with reduced motion", () => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    renderBars();
    renderWeeks();

    expect(calls).toEqual([]);
  });

  it("times each bar from its place", () => {
    expect(growthTiming(3, 35).delay).toBe(105);
  });
});

const MOTION = "(prefers-reduced-motion: no-preference)";

function expectStillWithReducedMotion(rules: readonly CssRule[]): void {
  const moving = rules.filter(({ body }) =>
    /(^|;)\s*(transition|animation)\b/.test(body),
  );
  expect(moving.length).toBeGreaterThan(0);
  for (const rule of moving) {
    expect(
      rule.media.some((each) => each.includes(MOTION)),
      rule.selector,
    ).toBe(true);
  }
}
