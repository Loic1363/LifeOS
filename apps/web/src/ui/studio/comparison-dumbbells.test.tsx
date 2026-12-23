import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../test/css-rules";
import {
  ComparisonDumbbells,
  crowdedBeside,
  dumbbellScaleTop,
  placeOnScale,
  type DumbbellRow,
} from "./ComparisonDumbbells";
import dumbbellStyles from "./ComparisonDumbbells.module.css?raw";
import { StudioSegments, nextSegmentIndex } from "./StudioSegments";
import segmentStyles from "./StudioSegments.module.css?raw";

type Period = "previous" | "week" | "month";

const SEGMENTS = [
  { key: "previous", label: "Prev", name: "Previous night" },
  { key: "week", label: "7 n", name: "7-night average" },
  { key: "month", label: "30 n", name: "30-night average" },
] as const;

const ROWS: Readonly<Record<Period, readonly DumbbellRow[]>> = {
  previous: [
    {
      key: "deep",
      label: "Deep",
      stage: "deep",
      value: 17,
      valueText: "17%",
      detail: "1 h 22",
      compared: { value: 14, differenceText: "+3", judgement: "better" },
      reading: ["Prev 14% (1 h 08)", "→ last 17% (1 h 22)"],
    },
    {
      key: "awake",
      label: "Awake",
      stage: "awake",
      value: 3,
      valueText: "3%",
      detail: "14 min",
      compared: { value: 2, differenceText: "+1", judgement: "worse" },
      reading: ["Prev 2% (10 min)", "→ last 3% (14 min)"],
    },
  ],
  week: [
    {
      key: "deep",
      label: "Deep",
      stage: "deep",
      value: 17,
      valueText: "17%",
      detail: "1 h 22",
      compared: { value: 16, differenceText: "+1", judgement: "better" },
      reading: ["7 n 16% (1 h 18)", "→ last 17% (1 h 22)"],
    },
    {
      key: "awake",
      label: "Awake",
      stage: "awake",
      value: 3,
      valueText: "3%",
      detail: "14 min",
      compared: { value: 3, differenceText: "=", judgement: "even" },
      reading: ["7 n 3% (15 min)", "→ last 3% (14 min)"],
    },
  ],
  month: [],
};

function Compared(): ReactElement {
  const [period, setPeriod] = useState<Period>("week");
  return (
    <>
      <StudioSegments
        label="Compare the stages with"
        segments={SEGMENTS}
        chosen={period}
        onChoose={setPeriod}
      />
      <ComparisonDumbbells
        label="Stages compared"
        rows={ROWS[period]}
        scaleTop={70}
        period={period}
      />
    </>
  );
}

const radios = (): HTMLElement[] => screen.getAllByRole("radio");

const checked = (): string[] =>
  radios()
    .filter((radio) => radio.getAttribute("aria-checked") === "true")
    .map((radio) => radio.getAttribute("aria-label") ?? "");

const rowNamed = (key: string): HTMLElement => {
  const row = document.querySelector<HTMLElement>(`[data-row-key="${key}"]`);
  if (row === null) {
    throw new Error(`no row ${key}`);
  }
  return row;
};

const rowNamedOrNull = (): HTMLElement | null =>
  document.querySelector<HTMLElement>("[data-row-key]");

const partIn = (row: HTMLElement, part: string): HTMLElement | null =>
  row.querySelector<HTMLElement>(`[data-part="${part}"]`);

const tap = (target: Element): void => {
  fireEvent(
    target,
    Object.assign(new MouseEvent("pointerup", { bubbles: true }), {
      pointerType: "touch",
    }),
  );
};

describe("StudioSegments", () => {
  it("is a radio group with the chosen period checked and the only one in the tab order", () => {
    render(<Compared />);

    expect(
      screen.getByRole("radiogroup", { name: "Compare the stages with" }),
    ).toBeInTheDocument();
    expect(radios().map((radio) => radio.textContent)).toEqual([
      "Prev",
      "7 n",
      "30 n",
    ]);
    expect(checked()).toEqual(["7-night average"]);
    expect(radios().map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("moves with the arrows without choosing, and chooses with Enter or Space", () => {
    render(<Compared />);
    const radio = (name: string): HTMLElement =>
      screen.getByRole("radio", { name });
    radio("7-night average").focus();

    fireEvent.keyDown(radio("7-night average"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(radio("30-night average"));
    expect(checked()).toEqual(["7-night average"]);

    fireEvent.keyDown(radio("30-night average"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(radio("Previous night"));
    fireEvent.keyDown(radio("Previous night"), { key: "Enter" });
    expect(checked()).toEqual(["Previous night"]);

    fireEvent.keyDown(radio("Previous night"), { key: "ArrowLeft" });
    fireEvent.keyDown(radio("30-night average"), { key: " " });
    expect(checked()).toEqual(["30-night average"]);
  });

  it("chooses on click and slides the pill to the chosen place", () => {
    render(<Compared />);

    fireEvent.click(screen.getByRole("radio", { name: "Previous night" }));

    expect(checked()).toEqual(["Previous night"]);
    expect(
      screen.getByRole("radiogroup").style.getPropertyValue("--index"),
    ).toBe("0");
  });

  it("wraps around and knows Home and End", () => {
    expect(nextSegmentIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(nextSegmentIndex("ArrowDown", 2, 3)).toBe(0);
    expect(nextSegmentIndex("Home", 2, 3)).toBe(0);
    expect(nextSegmentIndex("End", 0, 3)).toBe(2);
    expect(nextSegmentIndex("a", 0, 3)).toBeNull();
  });
});

describe("ComparisonDumbbells", () => {
  it("places this night and the period on one scale, with the line between them", () => {
    render(<Compared />);
    const deep = partIn(rowNamed("deep"), "dumbbell");

    expect(deep?.style.getPropertyValue("--night")).toBe(
      `${String(placeOnScale(17, 70))}%`,
    );
    expect(deep?.style.getPropertyValue("--period")).toBe(
      `${String(placeOnScale(16, 70))}%`,
    );
    expect(deep?.style.getPropertyValue("--from")).toBe(
      `${String(placeOnScale(16, 70))}%`,
    );
    expect(partIn(rowNamed("deep"), "dumbbell-line")?.dataset["drawFrom"]).toBe(
      "left",
    );
  });

  it("colors the ring and the difference by their judgement", () => {
    render(<Compared />);
    fireEvent.click(screen.getByRole("radio", { name: "Previous night" }));

    expect(
      ["deep", "awake"].map((key) => [
        partIn(rowNamed(key), "period-dot")?.dataset["judgement"],
        partIn(rowNamed(key), "difference")?.textContent,
        partIn(rowNamed(key), "difference")?.dataset["judgement"],
      ]),
    ).toEqual([
      ["better", "+3", "better"],
      ["worse", "+1", "worse"],
    ]);
    const colorOf = (judgement: string): string[] =>
      rulesOf(dumbbellStyles)
        .filter(({ selector }) =>
          selector.includes(`[data-judgement="${judgement}"]`),
        )
        .map(({ body }) => body.trim());
    expect(colorOf("better")).toEqual([
      "color: var(--studio-color-green);",
      "border-color: var(--studio-color-green);",
    ]);
    expect(colorOf("worse")).toEqual([
      "color: var(--studio-color-coral-text);",
      "border-color: var(--studio-color-coral-text);",
    ]);
  });

  it("keeps the same nodes when the period changes, and only changes their values", () => {
    render(<Compared />);
    const parts = (): (HTMLElement | null)[] => [
      rowNamed("deep"),
      partIn(rowNamed("deep"), "difference"),
      partIn(rowNamed("deep"), "period-dot"),
      partIn(rowNamed("deep"), "dumbbell-line"),
      partIn(rowNamed("deep"), "night-dot"),
    ];
    const before = parts();

    fireEvent.click(screen.getByRole("radio", { name: "Previous night" }));

    parts().forEach((node, index) => {
      expect(node).toBe(before[index]);
    });
    expect(partIn(rowNamed("deep"), "difference")?.textContent).toBe("+3");
  });

  it("fades the difference out, takes its new value, then fades it back in", async () => {
    const calls: {
      keyframes: Keyframe[];
      options: KeyframeAnimationOptions;
    }[] = [];
    const finish: (() => void)[] = [];
    const original = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "animate",
    );
    const fakeAnimate = function animate(
      keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
      options?: number | KeyframeAnimationOptions,
    ): Animation {
      calls.push({
        keyframes: keyframes as Keyframe[],
        options: options as KeyframeAnimationOptions,
      });
      const finished = new Promise<Animation>((resolve) => {
        finish.push(() => {
          resolve({} as Animation);
        });
      });
      return { finished, cancel: () => undefined } as unknown as Animation;
    };
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      writable: true,
      value: fakeAnimate,
    });
    try {
      render(<Compared />);
      fireEvent.click(screen.getByRole("radio", { name: "Previous night" }));
      const difference = partIn(rowNamed("deep"), "difference");

      expect(difference?.textContent).toBe("+1");
      expect(calls[0]).toEqual({
        keyframes: [{ opacity: 1 }, { opacity: 0 }],
        options: {
          duration: 225,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          fill: "forwards",
        },
      });

      await act(async () => {
        finish.forEach((resolve) => {
          resolve();
        });
        await Promise.resolve();
      });

      expect(partIn(rowNamed("deep"), "difference")).toBe(difference);
      expect(difference?.textContent).toBe("+3");
      expect(calls.at(-1)?.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    } finally {
      if (original === undefined) {
        Reflect.deleteProperty(HTMLElement.prototype, "animate");
      } else {
        Object.defineProperty(HTMLElement.prototype, "animate", original);
      }
    }
  });

  it("keeps the comparison text in each row, for the period chosen", () => {
    render(<Compared />);

    expect(partIn(rowNamed("deep"), "row-reading")?.textContent).toBe(
      "7 n 16% (1 h 18) → last 17% (1 h 22)",
    );
  });

  it("shows the comparison of a tapped row until the next tap", () => {
    render(<Compared />);

    tap(rowNamed("deep"));
    expect(rowNamed("deep").dataset["pinned"]).toBe("true");

    tap(rowNamed("awake"));
    expect(rowNamed("deep").dataset["pinned"]).toBe("false");
    expect(rowNamed("awake").dataset["pinned"]).toBe("true");

    tap(rowNamed("awake"));
    expect(rowNamed("awake").dataset["pinned"]).toBe("false");

    tap(rowNamed("deep"));
    tap(document.body);
    expect(rowNamed("deep").dataset["pinned"]).toBe("false");
  });

  it("ignores the mouse for pinning: hover shows the comparison instead", () => {
    render(<Compared />);

    fireEvent(
      rowNamed("deep"),
      Object.assign(new MouseEvent("pointerup", { bubbles: true }), {
        pointerType: "mouse",
      }),
    );

    expect(rowNamed("deep").dataset["pinned"]).toBe("false");
  });

  it("lets the comparison take the label's place only when a part of it cannot fit beside the label", () => {
    expect(crowdedBeside(150, 300, 60, 12)).toBe(false);
    expect(crowdedBeside(150, 203, 65, 12)).toBe(true);
    expect(rowNamedOrNull()).toBeNull();
  });

  it("scales from 0 to the next 10 % above the highest value, at least the least", () => {
    expect(dumbbellScaleTop([17, 54.3, 2], 70)).toBe(70);
    expect(dumbbellScaleTop([71], 70)).toBe(80);
    expect(dumbbellScaleTop([80], 70)).toBe(80);
    expect(placeOnScale(35, 70)).toBe(50);
  });
});

const POINTER = "(hover: hover)";
const MOTION = "(prefers-reduced-motion: no-preference)";

const inMedia = (rule: CssRule, query: string): boolean =>
  rule.media.some((each) => each.includes(query));

const plain = (css: string): CssRule[] =>
  rulesOf(css).filter(({ selector }) => !selector.startsWith("@keyframes"));

describe("the motion of the comparison", () => {
  it("moves nothing with reduced motion: every transition and animation waits for no-preference", () => {
    const moving = [...plain(dumbbellStyles), ...plain(segmentStyles)].filter(
      ({ body }) => /(^|;)\s*(transition|animation)\b/.test(body),
    );

    expect(moving.length).toBeGreaterThan(4);
    for (const rule of moving) {
      expect(inMedia(rule, MOTION), rule.selector).toBe(true);
    }
  });

  it("answers hover only for a pointer that can hover", () => {
    const hovers = [...plain(dumbbellStyles), ...plain(segmentStyles)].filter(
      ({ selector }) => selector.includes(":hover"),
    );

    expect(hovers.length).toBeGreaterThan(0);
    for (const rule of hovers) {
      expect(inMedia(rule, POINTER), rule.selector).toBe(true);
    }
  });

  it("presses a period in on click and grows the dots on a row, by Studio factors", () => {
    expect(
      plain(segmentStyles).find(
        ({ selector }) => selector === ".segment:active",
      )?.body,
    ).toContain("scale(var(--studio-factor-press))");
    expect(dumbbellStyles).toContain("scale(var(--studio-factor-dot-grow))");
  });

  it("takes every duration, delay, size, distance and easing from the Studio tokens", () => {
    for (const css of [dumbbellStyles, segmentStyles]) {
      expect(css).not.toMatch(
        /\d(ms|s|px)\b|cubic-bezier|scaleX?\((?![01]\))\d|translateY\(-?\d+px\)/,
      );
    }
    expect(dumbbellStyles).toContain("var(--studio-motion-compare-move)");
    expect(dumbbellStyles).toContain("var(--studio-motion-line-draw-delay)");
    expect(segmentStyles).toContain("var(--studio-motion-segment-slide)");
  });
});
