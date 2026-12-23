import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { rulesOf, type CssRule } from "../../../test/css-rules";
import { setViewportWidth, WIDE_VIEWPORT_WIDTH } from "../../../test/viewport";
import { LIST_LINES } from "./list-lines";
import { ListToggle } from "./ListToggle";
import toggleStyles from "./ListToggle.module.css?raw";
import nightStyles from "./NightBars.module.css?raw";
import { riseBeyondView, useKeptInView } from "./use-kept-in-view";

const CLOSED = "Show 30 nights";
const OPEN = "Show 7 nights";

const POINTER = "(hover: hover)";
const MOTION = "(prefers-reduced-motion: no-preference)";
const ANSWERING = /:hover|:focus-visible/;

const movingIn = (rule: CssRule): boolean =>
  declarations(rule.body).some(
    (declaration) =>
      declaration.startsWith("animation:") ||
      (declaration.startsWith("transform:") && ANSWERING.test(rule.selector)) ||
      (declaration.startsWith("transition") &&
        /transform|opacity/.test(declaration)),
  );

const declarations = (body: string): string[] =>
  body
    .split(";")
    .map((each) => each.trim().replace(/\s+/g, " "))
    .filter((each) => each !== "");

const plainRules = (css: string): CssRule[] =>
  rulesOf(css).filter(({ selector }) => !selector.startsWith("@keyframes"));

const inMedia = (rule: CssRule, query: string): boolean =>
  rule.media.some((each) => each.includes(query));

function Toggled({ first = false }: { first?: boolean }): ReactElement {
  const [expanded, setExpanded] = useState(first);
  return (
    <ListToggle
      expanded={expanded}
      closedLabel={CLOSED}
      openLabel={OPEN}
      onToggle={() => {
        setExpanded((before) => !before);
      }}
    />
  );
}

const labels = (): readonly (string | null)[] =>
  [...document.querySelectorAll('[data-shown="true"]')].map(
    (each) => each.textContent,
  );

const swapped = (): string | null | undefined =>
  document.querySelector("[data-swapped]")?.getAttribute("data-swapped");

afterEach(() => {
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("ListToggle", () => {
  it("names the longer list while it is closed, and says it is closed", () => {
    render(<Toggled />);

    const button = screen.getByRole("button", { name: CLOSED });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(labels()).toEqual([CLOSED]);
  });

  it("names the shorter list once open, and back again", () => {
    render(<Toggled />);

    fireEvent.click(screen.getByRole("button", { name: CLOSED }));
    const open = screen.getByRole("button", { name: OPEN });
    expect(open).toHaveAttribute("aria-expanded", "true");
    expect(labels()).toEqual([OPEN]);

    fireEvent.click(open);
    expect(screen.getByRole("button", { name: CLOSED })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(labels()).toEqual([CLOSED]);
  });

  it("keeps both labels in one place, so its width never jumps", () => {
    render(<Toggled />);

    const words = [
      ...document.querySelectorAll<HTMLElement>("[data-shown]"),
    ].map((each) => [each.textContent, getComputedStyle(each).gridArea]);
    expect(words).toEqual([
      [CLOSED, "1 / 1"],
      [OPEN, "1 / 1"],
    ]);
  });

  it("crossfades its label only once it has changed, not when it first shows", () => {
    render(<Toggled first />);

    expect(swapped()).toBe("false");
    expect(labels()).toEqual([OPEN]);
    fireEvent.click(screen.getByRole("button", { name: OPEN }));
    expect(swapped()).toBe("true");
  });

  it("draws three lines of different lengths from one left end, and a fourth hidden one", () => {
    render(<Toggled />);

    const lines = [
      ...document.querySelectorAll<SVGLineElement>("[data-line]"),
    ].map((line) => ({
      name: line.dataset["line"],
      from: line.getAttribute("x1"),
      length: Number(line.getAttribute("x2")) - Number(line.getAttribute("x1")),
    }));
    expect(lines.map(({ name }) => name)).toEqual([
      "first",
      "second",
      "third",
      "extra",
    ]);
    expect(new Set(lines.map(({ from }) => from)).size).toBe(1);
    expect(new Set(lines.slice(0, 3).map(({ length }) => length)).size).toBe(3);
    expect(Math.min(...lines.map(({ length }) => length))).toBe(
      lines[3]?.length,
    );
    expect(LIST_LINES).toHaveLength(4);
  });
});

describe("the motion of the list toggle and of the rows", () => {
  it("moves nothing with reduced motion: every movement waits for no-preference", () => {
    const moves = [
      ...plainRules(toggleStyles),
      ...plainRules(nightStyles),
    ].filter(movingIn);

    expect(moves.length).toBeGreaterThan(0);
    for (const rule of moves) {
      expect(inMedia(rule, MOTION), rule.selector).toBe(true);
    }
  });

  it("stretches the lines on hover only for a pointer that can hover, and on keyboard focus", () => {
    const stretch = plainRules(toggleStyles).filter(({ body }) =>
      body.includes("scaleX"),
    );

    expect(
      stretch.map(({ selector, media }) => [
        selector,
        media.some((each) => each.includes(POINTER)),
      ]),
    ).toEqual([
      [".button:focus-visible .line", false],
      [".button:hover .line", true],
    ]);
  });

  it("takes every duration, delay, distance, scale and easing from the Studio tokens", () => {
    const rowMotion = nightStyles.slice(nightStyles.indexOf("data-presence"));
    for (const css of [toggleStyles, rowMotion]) {
      expect(css).not.toMatch(
        /\d(ms|s)\b|cubic-bezier|scaleX?\(\d|translateY\(-?\d/,
      );
    }
    expect(toggleStyles).toMatch(/--studio-motion-list-line-step/);
    expect(toggleStyles).toMatch(/--studio-factor-list-line-first/);
    expect(toggleStyles).toMatch(/--studio-size-label-shift/);
    expect(nightStyles).toMatch(/--studio-motion-list-row/);
  });

  it("lightens the surface and the border on hover, as tokens, with the duration and easing of the tabs", () => {
    const hover = plainRules(toggleStyles).find(({ selector }) =>
      selector.startsWith(".button:hover"),
    );
    const base = plainRules(toggleStyles).find(
      ({ selector }) => selector === ".button",
    );

    expect(hover?.media.some((each) => each.includes(POINTER))).toBe(true);
    expect(declarations(hover?.body ?? "")).toEqual([
      "border-color: var(--studio-color-toggle-hover-edge)",
      "background: var(--studio-color-toggle-hover-surface)",
    ]);
    expect(declarations(base?.body ?? "")).toContain(
      "transition: background-color var(--studio-motion-tab-hover) var(--studio-ease-tab-hover), border-color var(--studio-motion-tab-hover) var(--studio-ease-tab-hover)",
    );
  });
});

describe("keeping the toggle in view when the list closes", () => {
  it("scrolls only by what the button would rise above the view", () => {
    expect(riseBeyondView(500, 200, 100, 12)).toBe(0);
    expect(riseBeyondView(300, 250, 100, 12)).toBe(62);
  });

  function keptWith(top: number, reduced: boolean) {
    setViewportWidth(WIDE_VIEWPORT_WIDTH, { reducedMotion: reduced });
    const scroller = document.createElement("div");
    scroller.style.overflowY = "auto";
    Object.defineProperty(scroller, "scrollHeight", { value: 2000 });
    Object.defineProperty(scroller, "clientHeight", { value: 900 });
    scroller.getBoundingClientRect = () => new DOMRect(0, 40, 1000, 900);
    const scrollBy = vi.fn();
    scroller.scrollBy = scrollBy;
    const button = document.createElement("button");
    button.getBoundingClientRect = () => new DOMRect(0, top, 100, 36);
    scroller.append(button);
    document.body.append(scroller);
    const { result } = renderHook(() => useKeptInView<HTMLButtonElement>());
    result.current.ref.current = button;
    result.current.keepThroughRise(400);
    scroller.remove();
    return scrollBy;
  }

  it("scrolls smoothly when the button would leave the view", () => {
    expect(keptWith(300, false)).toHaveBeenCalledWith({
      top: -140,
      behavior: "smooth",
    });
  });

  it("jumps at once with reduced motion", () => {
    expect(keptWith(300, true)).toHaveBeenCalledWith({
      top: -140,
      behavior: "instant",
    });
  });

  it("leaves the page alone when the button stays in view", () => {
    expect(keptWith(800, false)).not.toHaveBeenCalled();
  });
});
