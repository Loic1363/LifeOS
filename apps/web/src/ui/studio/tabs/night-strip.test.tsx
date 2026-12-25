import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rulesOf } from "../../../../test/css-rules";
import {
  setViewportWidth,
  WIDE_VIEWPORT_WIDTH,
} from "../../../../test/viewport";
import markStyles from "../chart-marks.module.css?raw";
import {
  NightStrip,
  stripBarWidth,
  type StripBar,
  type StripNote,
} from "./NightStrip";
import stripStyles from "./NightStrip.module.css?raw";
import { RecordFigures, type RecordFiguresProps } from "./RecordFigures";
import recordStyles from "./RecordFigures.module.css?raw";
import tabStyles from "./StudioTabs.module.css?raw";

const BARS: readonly StripBar[] = [
  { key: "a", title: "Mon 21 Dec", mark: "sleep-one", valueText: "5 h 40 min" },
  { key: "b", title: "Tue 22 Dec", mark: "missing", valueText: "Not recorded" },
  {
    key: "c",
    title: "Wed 23 Dec",
    mark: "sleep-four",
    valueText: "7 h 50 min",
  },
  { key: "d", title: "Thu 24 Dec", mark: "goal-met", valueText: "8 h 2 min" },
];

const RECORDS: RecordFiguresProps = {
  title: "Last 30 nights",
  average: {
    label: "Average",
    note: undefined,
    slots: [
      { value: "7", unit: "h" },
      { value: "04", unit: "min" },
    ],
  },
  records: [
    {
      key: "longest",
      label: "Longest",
      date: "Fri 25 Dec",
      slots: [
        { value: "8", unit: "h" },
        { value: "02", unit: "min" },
      ],
      share: 0.89,
      tone: "bright",
    },
    {
      key: "shortest",
      label: "Shortest",
      date: "Sun 6 Dec",
      slots: [
        { value: "5", unit: "h" },
        { value: "43", unit: "min" },
      ],
      share: 0.64,
      tone: "deep",
    },
  ],
  averageShare: 0.78,
  averageLead: "30-night average",
  averageValue: "7 h 04",
};

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

let delays: number[] = [];
let sides: string[] = [];
let original: PropertyDescriptor | undefined;

beforeEach(() => {
  delays = [];
  sides = [];
  original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    writable: true,
    value: function animate(
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ): Animation {
      delays.push(Number(options.delay));
      sides.push(String(keyframes[0]?.["clipPath"]));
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
});

const strip = (
  foot: readonly StripNote[] = [
    { key: "at-goal", figure: "1", words: "at goal", tone: "green" },
    { key: "gap", figure: "−55 min", words: "a night", tone: "coral" },
  ],
) => (
  <NightStrip
    line="Last 30 nights against your 8 h goal"
    bars={BARS}
    foot={foot}
  />
);

describe("the 30-night strip", () => {
  it("draws one thin bar per night in its mark, the green of a night at the goal and an outline for a night not recorded", () => {
    render(strip());

    expect(
      screen.getByText("Last 30 nights against your 8 h goal"),
    ).toBeVisible();
    expect(partsNamed("strip-bar").map((bar) => bar.dataset["mark"])).toEqual([
      "sleep-one",
      "missing",
      "sleep-four",
      "goal-met",
    ]);
    const marks = rulesOf(markStyles);
    expect(
      marks.find(({ selector }) => selector === '.mark[data-mark="goal-met"]')
        ?.body,
    ).toContain("background: var(--studio-color-green)");
    expect(
      rulesOf(stripStyles).find(({ selector }) => selector === ".bar")?.body,
    ).toContain("border-radius: var(--studio-radius-strip)");
  });

  it("puts the nights at the goal on the left in green and the gap on the right in the color of a worse value", () => {
    render(strip());
    const notes = partsNamed("strip-note");

    expect(
      notes.map((note) => [note.textContent, note.dataset["tone"]]),
    ).toEqual([
      ["1 at goal", "green"],
      ["−55 min a night", "coral"],
    ]);
    const rules = rulesOf(stripStyles);
    expect(rules.find(({ selector }) => selector === ".foot")?.body).toContain(
      "justify-content: space-between",
    );
    expect(
      rules.find(
        ({ selector }) => selector === '.note[data-tone="green"] .figure',
      )?.body,
    ).toContain("var(--studio-color-green)");
    expect(
      rules.find(
        ({ selector }) => selector === '.note[data-tone="coral"] .figure',
      )?.body,
    ).toContain("var(--studio-color-worse)");
  });

  it("writes No target alone when there is no goal", () => {
    render(
      strip([
        { key: "no-target", figure: "", words: "No target", tone: "neutral" },
      ]),
    );

    expect(partsNamed("strip-note").map((note) => note.textContent)).toEqual([
      "No target",
    ]);
  });

  it("gives the date and the hours of a night in its box, from the keyboard or a tap", () => {
    render(strip());
    const reader = screen.getByRole("slider", {
      name: "Last 30 nights against your 8 h goal, day by day",
    });

    fireEvent.focus(reader);
    expect(reader).toHaveAttribute("aria-valuetext", "Thu 24 Dec: 8 h 2 min");
    fireEvent.keyDown(reader, { key: "Home" });
    expect(screen.getByText("Mon 21 Dec")).toBeInTheDocument();
    expect(screen.getByText("5 h 40 min")).toBeInTheDocument();
    fireEvent.blur(reader);

    fireEvent.pointerDown(reader, { pointerType: "touch", clientX: 0 });
    fireEvent.pointerLeave(reader, { pointerType: "touch" });
    expect(screen.getByText("Mon 21 Dec")).toBeInTheDocument();
  });

  it("brings the bars in one after another, 18 ms apart, a night not recorded standing still", () => {
    render(strip());

    expect(delays).toEqual([0, 36, 54]);
    expect(sides[0]).toContain("inset(100% 0 0 0");
  });

  it("keeps a slot of air between thin bars", () => {
    expect(stripBarWidth(12)).toBe(9);
    expect(stripBarWidth(3)).toBe(2);
  });
});

describe("the record figures", () => {
  it("give the average, then each record with its label left and its date right, and its value in large figures", () => {
    render(<RecordFigures {...RECORDS} />);

    expect(
      screen.getByRole("heading", { name: "Last 30 nights" }),
    ).toBeVisible();
    expect(partsNamed("record").map((record) => record.textContent)).toEqual([
      "LongestFri 25 Dec8 h02 min",
      "ShortestSun 6 Dec5 h43 min",
    ]);
    expect(
      rulesOf(recordStyles).find(({ selector }) => selector === ".head")?.body,
    ).toContain("justify-content: space-between");
  });

  it("draw each record on a 0 to 9 hour track, the longest bright and the shortest deep, crossed at the average", () => {
    render(<RecordFigures {...RECORDS} />);
    const tracks = partsNamed("record-track");

    expect(
      tracks.map((track) => track.style.getPropertyValue("--share")),
    ).toEqual(["0.89", "0.64"]);
    expect(
      tracks.map((track) => track.style.getPropertyValue("--average")),
    ).toEqual(["0.78", "0.78"]);
    expect(partsNamed("average-tick")).toHaveLength(2);
    const rules = rulesOf(recordStyles);
    expect(
      rules.find(
        ({ selector }) => selector === '.record[data-tone="bright"] .bar',
      )?.body,
    ).toContain("var(--studio-color-records-longest)");
    expect(
      rules.find(
        ({ selector }) => selector === '.record[data-tone="deep"] .bar',
      )?.body,
    ).toContain("var(--studio-color-records-shortest)");
    expect(rules.find(({ selector }) => selector === ".tick")?.body).toContain(
      "left: calc(var(--average) * 100%)",
    );
  });

  it("show the 30-night average in a box on hover, focus or tap, and grow the bars from the left", () => {
    render(<RecordFigures {...RECORDS} />);
    const [longest, shortest] = partsNamed("record-track");

    expect(sides.every((side) => side.includes("inset(0 100% 0 0"))).toBe(true);
    expect(delays).toEqual([0, 120]);
    expect(screen.queryByText("30-night average")).toBeNull();

    if (longest !== undefined) {
      fireEvent.pointerEnter(longest);
    }
    expect(screen.getByText("30-night average")).toBeInTheDocument();
    expect(screen.getByText("7 h 04")).toBeInTheDocument();
    if (longest !== undefined) {
      fireEvent.pointerLeave(longest, { pointerType: "mouse" });
    }
    expect(screen.queryByText("30-night average")).toBeNull();

    if (shortest !== undefined) {
      fireEvent.focus(shortest);
    }
    expect(screen.getByText("30-night average")).toBeInTheDocument();
    expect(shortest).toHaveAccessibleName("30-night average 7 h 04");
    if (shortest !== undefined) {
      fireEvent.blur(shortest);
      fireEvent.pointerDown(shortest, { pointerType: "touch" });
      fireEvent.pointerLeave(shortest, { pointerType: "touch" });
    }
    expect(screen.getByText("30-night average")).toBeInTheDocument();
  });
});

describe("the header of a page with tabs", () => {
  it("anchors its actions, so a popover opens under its button and never below the page", () => {
    expect(
      rulesOf(tabStyles).find(({ selector }) => selector === ".actions")?.body,
    ).toContain("position: relative");
  });
});
