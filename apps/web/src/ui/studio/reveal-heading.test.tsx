import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rulesOf, type CssRule } from "../../../test/css-rules";
import infoStyles from "./InfoTip.module.css?raw";
import { infoTipPlaceOf, boundsOf } from "./info-tip-place";
import { RevealHeading } from "./RevealHeading";
import revealStyles from "./RevealHeading.module.css?raw";

const FIGURES = [
  { key: "average", label: "avg", value: "76", note: "28 n" },
  { key: "best", label: "best", value: "87" },
  { key: "week", label: "7 n", value: "81" },
] as const;

const heading = () => (
  <>
    <RevealHeading
      title="Score every night"
      titleId="score-title"
      level="h2"
      figures={FIGURES}
      spoken={["Avg 76 · 28 of 30 n", "Best 87"]}
      infoLabel="Key of the squares"
      info={<p>Under 60</p>}
    />
    <p data-testid="elsewhere">Elsewhere</p>
  </>
);

const revealed = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>(
    '[data-part="reveal-heading"]',
  );
  if (element === null) {
    throw new Error("The heading is not drawn");
  }
  return element;
};

const infoButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Key of the squares" });

const tap = (target: Element): void => {
  fireEvent(
    target,
    Object.assign(new MouseEvent("pointerup", { bubbles: true }), {
      pointerType: "touch",
    }),
  );
};

describe("RevealHeading", () => {
  it("shows the title alone with a round i, its figures drawn but hidden from view and from speech", () => {
    render(heading());

    expect(
      screen.getByRole("heading", { level: 2, name: "Score every night" }),
    ).toHaveAttribute("id", "score-title");
    expect(infoButton().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const figures = document.querySelector('[data-part="revealed-figures"]');
    expect(figures).toHaveAttribute("aria-hidden", "true");
    expect(figures).toHaveTextContent("avg7628 nbest877 n81");
    expect(revealed()).toHaveAttribute("data-shown", "false");
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("keeps every fact in words for those who listen", () => {
    render(heading());

    expect(revealed()).toHaveTextContent("Avg 76 · 28 of 30 n. Best 87");
  });

  it("shows the figures on a tap of the header until the next tap", () => {
    render(heading());

    tap(screen.getByRole("heading", { level: 2 }));
    expect(revealed()).toHaveAttribute("data-shown", "true");
    tap(screen.getByRole("heading", { level: 2 }));
    expect(revealed()).toHaveAttribute("data-shown", "false");
    tap(screen.getByRole("heading", { level: 2 }));
    tap(screen.getByTestId("elsewhere"));
    expect(revealed()).toHaveAttribute("data-shown", "false");
  });
});

describe("the i of a heading", () => {
  it("opens its box on keyboard focus and closes it on blur or Escape", () => {
    render(heading());

    fireEvent.focus(infoButton());
    expect(infoButton()).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("note", { name: "Key of the squares" }),
    ).toHaveTextContent("Under 60");
    fireEvent.blur(infoButton());
    expect(screen.queryByRole("note")).toBeNull();
    fireEvent.focus(infoButton());
    fireEvent.keyDown(infoButton(), { key: "Escape" });
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("opens on a tap or a click, and closes on the next one or outside", () => {
    render(heading());

    fireEvent.pointerDown(infoButton());
    fireEvent.focus(infoButton());
    fireEvent.click(infoButton());
    expect(screen.getByRole("note")).toBeInTheDocument();
    fireEvent.pointerDown(infoButton());
    fireEvent.click(infoButton());
    expect(screen.queryByRole("note")).toBeNull();
    fireEvent.click(infoButton());
    fireEvent.pointerDown(screen.getByTestId("elsewhere"));
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("leaves the figures of the header as they are when tapped", () => {
    render(heading());

    tap(infoButton());
    expect(revealed()).toHaveAttribute("data-shown", "false");
  });
});

const POINTER = "(hover: hover)";
const MOTION = "(prefers-reduced-motion: no-preference)";

const inMedia = (rule: CssRule, query: string): boolean =>
  rule.media.some((each) => each.includes(query));

describe("the look of a revealed heading", () => {
  const rules = [...rulesOf(revealStyles), ...rulesOf(infoStyles)];

  it("slides its figures in from the left by a Studio distance, in the reveal time and easing", () => {
    const figures = rules.find(
      ({ selector, media }) => selector === ".figures" && media.length === 0,
    );
    expect(figures?.body).toContain("opacity: 0");
    expect(figures?.body).toContain(
      "translateX(calc(var(--studio-size-reveal-shift) * -1))",
    );
    const moving = rules.filter(({ body }) =>
      /(^|;)\s*(transition|animation)\b/.test(body),
    );
    expect(moving.length).toBeGreaterThan(0);
    for (const rule of moving) {
      expect(inMedia(rule, MOTION), rule.selector).toBe(true);
      expect(rule.body).toContain("var(--studio-motion-reveal)");
      expect(rule.body).toContain("var(--studio-ease-reveal)");
    }
  });

  it("reveals on hover only for a pointer that can hover, and on focus or a tap always", () => {
    const hovers = rules.filter(({ selector }) => selector.includes(":hover"));
    expect(hovers.length).toBeGreaterThan(0);
    for (const rule of hovers) {
      expect(inMedia(rule, POINTER), rule.selector).toBe(true);
    }
    expect(
      rules.find(({ selector }) => selector.includes(":focus-within"))
        ?.selector,
    ).toContain('.heading[data-shown="true"] .figures');
  });
});

describe("the i itself", () => {
  it("is drawn upright and centred in its circle: no italic, no letter, a dot and a stem on the middle line", () => {
    render(heading());
    const glyph = infoButton().querySelector("svg");

    expect(glyph).toHaveAttribute("viewBox", "0 0 16 16");
    expect(glyph?.querySelector("circle")).toHaveAttribute("cx", "8");
    const stem = glyph?.querySelector("rect");
    expect(
      Number(stem?.getAttribute("x")) + Number(stem?.getAttribute("width")) / 2,
    ).toBe(8);
    expect(infoButton().textContent).toBe("");
    for (const { body } of rulesOf(infoStyles)) {
      expect(body).not.toMatch(/italic|oblique/);
    }
  });
});

describe("the place of the box of the i", () => {
  const WINDOW = { left: 0, top: 0, right: 1440, bottom: 800 };
  const PANEL = { left: 256, top: 212, right: 1416, bottom: 780 };
  const bounds = boundsOf(PANEL, WINDOW, 8);
  const SIZE = { width: 280, height: 160 };

  it("keeps inside both the panel and the window, less a margin", () => {
    expect(bounds).toEqual({ left: 264, top: 220, right: 1408, bottom: 772 });
    expect(
      boundsOf({ left: -20, top: 100, right: 1500, bottom: 900 }, WINDOW, 8),
    ).toEqual({ left: 8, top: 108, right: 1432, bottom: 792 });
  });

  it("opens below the i when there is room, starting at the i", () => {
    expect(
      infoTipPlaceOf(
        { left: 420, top: 400, right: 436, bottom: 416 },
        SIZE,
        bounds,
        4,
      ),
    ).toEqual({ side: "below", shift: 0, room: null });
  });

  it("opens above the i when there is no room below", () => {
    expect(
      infoTipPlaceOf(
        { left: 420, top: 660, right: 436, bottom: 676 },
        SIZE,
        bounds,
        4,
      ).side,
    ).toBe("above");
  });

  it("stays below when there is even less room above", () => {
    const tall = { width: 280, height: 500 };
    expect(
      infoTipPlaceOf(
        { left: 420, top: 300, right: 436, bottom: 316 },
        tall,
        bounds,
        4,
      ).side,
    ).toBe("below");
  });

  it("shifts left to stay inside on the right, and right on the left", () => {
    expect(
      infoTipPlaceOf(
        { left: 1300, top: 400, right: 1316, bottom: 416 },
        SIZE,
        bounds,
        4,
      ).shift,
    ).toBe(1408 - 280 - 1300);
    expect(
      infoTipPlaceOf(
        { left: 250, top: 400, right: 266, bottom: 416 },
        SIZE,
        bounds,
        4,
      ).shift,
    ).toBe(14);
  });

  it("narrows to the room it has when even that is too small", () => {
    expect(
      infoTipPlaceOf(
        { left: 100, top: 100, right: 116, bottom: 116 },
        { width: 400, height: 100 },
        { left: 10, top: 10, right: 310, bottom: 700 },
        4,
      ),
    ).toEqual({ side: "below", shift: -90, room: 300 });
  });
});
