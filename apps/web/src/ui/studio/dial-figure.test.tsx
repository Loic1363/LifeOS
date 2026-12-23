import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../test/css-rules";
import { setViewportWidth, WIDE_VIEWPORT_WIDTH } from "../../../test/viewport";
import {
  angleOfMinute,
  arcPath,
  dialArcOf,
  dialGeometry,
  pointAt,
} from "./dial-geometry";
import { DialFigure, type DialFigureProps } from "./DialFigure";
import dialStyles from "./DialFigure.module.css?raw";

const NIGHT: DialFigureProps = {
  title: "You slept",
  span: { from: -75, to: 407 },
  hourLabel: (hour) => String(hour).padStart(2, "0"),
  duration: { minutes: 468, hoursUnit: "h", text: "7 h 48 min" },
  times: "22:45 → 06:47",
  hover: "Asleep 22:45 · up 06:47",
  empty: "–",
  dialLabel: "24-hour dial: asleep 22:45, up 06:47, 7 h 48 min",
  aside: {
    label: "Score",
    value: 83,
    emptyText: "No score",
    note: { text: "+7 vs 30-night avg", tone: "above" },
    chips: [{ text: "Best in 13 nights", tone: "green" }],
  },
};

const NOT_RECORDED: DialFigureProps = {
  ...NIGHT,
  span: null,
  duration: null,
  times: null,
  hover: null,
  empty: "Not recorded",
  dialLabel: "24-hour dial: night not recorded",
  aside: null,
};

const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`);

afterEach(() => {
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the angles of the 24-hour dial", () => {
  it("puts midnight at the top and turns clockwise, a quarter every 6 hours", () => {
    expect([0, 360, 720, 1080, 1440, -60].map(angleOfMinute)).toEqual([
      0, 90, 180, 270, 0, 345,
    ]);
  });

  it("draws a night that crosses midnight from the time asleep, clockwise, to the wake time", () => {
    const arc = dialArcOf({ from: -75, to: 407 });

    expect(arc.startAngle).toBe(341.25);
    expect(arc.sweep).toBeCloseTo(120.5, 6);
  });

  it("draws a night that starts after midnight from that hour", () => {
    expect(dialArcOf({ from: 30, to: 420 })).toEqual({
      startAngle: 7.5,
      sweep: 97.5,
    });
  });

  it("draws a daytime sleep and a long one with the large arc", () => {
    expect(dialArcOf({ from: 780, to: 900 })).toEqual({
      startAngle: 195,
      sweep: 30,
    });
    const long = dialArcOf({ from: -240, to: 540 });
    expect(long).toEqual({ startAngle: 300, sweep: 195 });
    expect(arcPath(100, 50, long).split(" ")[7]).toBe("1");
    expect(
      arcPath(100, 50, dialArcOf({ from: 30, to: 420 })).split(" ")[7],
    ).toBe("0");
  });

  it("finds points on the ring from the top", () => {
    expect(pointAt(100, 50, 0)).toEqual({ x: 100, y: 50 });
    const right = pointAt(100, 50, 90);
    expect([Math.round(right.x), Math.round(right.y)]).toEqual([150, 100]);
  });

  it("has 24 ticks, longer every 6 hours, and labels at 00, 06, 12 and 18 outside the ring", () => {
    const geometry = dialGeometry();

    expect(geometry.ticks).toHaveLength(24);
    expect(
      geometry.ticks.filter(({ long }) => long).map(({ hour }) => hour),
    ).toEqual([0, 6, 12, 18]);
    expect(geometry.labels.map(({ hour }) => hour)).toEqual([0, 6, 12, 18]);
    const top = geometry.labels[0]?.at;
    expect(top?.y).toBeLessThan(geometry.center - geometry.ring);
  });
});

describe("DialFigure", () => {
  it("shows the night's arc with a dot at each end, the duration, its times and the score", () => {
    render(<DialFigure {...NIGHT} />);

    expect(part("dial-arc")?.dataset).toMatchObject({
      start: "341.25",
      sweep: "120.5",
    });
    expect(part("dial-start")).not.toBeNull();
    expect(part("dial-finish")).not.toBeNull();
    expect(
      screen.getByRole("img", {
        name: "24-hour dial: asleep 22:45, up 06:47, 7 h 48 min",
      }),
    ).toBeInTheDocument();
    expect(part("dial-figure")?.textContent).toContain("7 h 48 min");
    expect(part("dial-figure")?.textContent).toContain("22:45 → 06:47");
    expect(part("dial-aside")?.textContent).toContain("Score");
    expect(part("dial-aside")?.textContent).toContain("83");
    expect(part("dial-note")).toHaveAttribute("data-tone", "above");
    expect(part("dial-aside")?.textContent).toContain("Best in 13 nights");
  });

  it("shows the empty ring, Not recorded and no score for a night not recorded", () => {
    render(<DialFigure {...NOT_RECORDED} />);

    expect(part("dial-arc")).toBeNull();
    expect(part("dial-start")).toBeNull();
    expect(part("dial-aside")).toBeNull();
    expect(part("dial")?.textContent).toContain("Not recorded");
    expect(
      screen.getByRole("img", { name: "24-hour dial: night not recorded" }),
    ).toBeInTheDocument();
  });

  it("shows the times in a small box while the arc is hovered", () => {
    render(<DialFigure {...NIGHT} />);
    const arc = part("dial-arc");
    if (arc === null) {
      throw new Error("no arc");
    }

    fireEvent.pointerEnter(arc);
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Asleep 22:45 · up 06:47",
    );
    fireEvent.pointerLeave(arc);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("shows the duration and the score at once with reduced motion", () => {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: true });
    render(<DialFigure {...NIGHT} />);

    expect(
      [...document.querySelectorAll('[aria-hidden="true"]')].map(
        (element) => element.textContent,
      ),
    ).toEqual(["7 h 48", "Score", "83"]);
    expect(part("dial-aside")?.textContent).toContain("Score 83");
  });
});

const MOTION = "(prefers-reduced-motion: no-preference)";
const plain = (css: string): CssRule[] =>
  rulesOf(css).filter(({ selector }) => !selector.startsWith("@keyframes"));

describe("the motion of the dial", () => {
  it("draws the arc and fades its ends only without reduced motion", () => {
    const moving = plain(dialStyles).filter(({ body }) =>
      /(^|;)\s*(transition|animation)\b/.test(body),
    );

    expect(moving.map(({ selector }) => selector)).toEqual([
      ".arc",
      ".end",
      '.end[data-end="finish"]',
    ]);
    for (const rule of moving) {
      expect(rule.media.some((each) => each.includes(MOTION))).toBe(true);
    }
  });

  it("takes its durations, delays, sizes, colors and easing from the Studio tokens", () => {
    expect(dialStyles).not.toMatch(
      /\d(ms|s|px)\b|cubic-bezier|#[0-9a-f]{3,6}\b/i,
    );
    for (const token of [
      "--studio-motion-dial-draw",
      "--studio-motion-dial-draw-delay",
      "--studio-motion-dial-end-fade",
      "--studio-ease-dial-draw",
      "--studio-size-dial",
      "--studio-color-dial-arc",
      "--studio-color-dial-end",
    ]) {
      expect(dialStyles).toContain(`var(${token})`);
    }
  });
});
