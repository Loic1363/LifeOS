import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultScale } from "../../style";
import { ProgressBar } from "./ProgressBar";
import {
  shiftInsideViewport,
  VIEWPORT_SHIFT_PROPERTY,
} from "./use-inside-viewport";

const PHONE_WIDTH = 390;
const MARGIN = defaultScale.gutterPx.narrow;
const PANEL_WIDTH = 220;
const PANEL_HEIGHT = 120;

function boxAt(left: number, width: number): DOMRect {
  return {
    left,
    right: left + width,
    width,
    top: 0,
    bottom: PANEL_HEIGHT,
    height: PANEL_HEIGHT,
    x: left,
    y: 0,
    toJSON: () => ({}),
  };
}

describe("shiftInsideViewport", () => {
  it("leaves a panel that fits where it is", () => {
    expect(
      shiftInsideViewport({ left: 36, right: 256 }, PHONE_WIDTH, MARGIN),
    ).toBe(0);
  });

  it("leaves a panel that ends exactly at the margin where it is", () => {
    expect(
      shiftInsideViewport(
        { left: 154, right: PHONE_WIDTH - MARGIN },
        PHONE_WIDTH,
        MARGIN,
      ),
    ).toBe(0);
  });

  it("brings a panel that passes the right edge back to the margin", () => {
    expect(
      shiftInsideViewport({ left: 256, right: 476 }, PHONE_WIDTH, MARGIN),
    ).toBe(PHONE_WIDTH - MARGIN - 476);
  });

  it("brings a panel that starts before the left margin back to it", () => {
    expect(
      shiftInsideViewport({ left: -20, right: 200 }, PHONE_WIDTH, MARGIN),
    ).toBe(MARGIN + 20);
  });

  it("keeps the start of a panel wider than the screen visible", () => {
    const shift = shiftInsideViewport(
      { left: 100, right: 500 },
      PHONE_WIDTH,
      MARGIN,
    );
    expect(100 + shift).toBe(MARGIN);
  });
});

describe("a progress breakdown near the edge of the screen", () => {
  let panelLeft = 0;

  function openHealth(): HTMLElement {
    fireEvent.focus(screen.getByRole("group", { name: "Health" }));
    return screen.getByRole("tooltip");
  }

  beforeEach(() => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      PHONE_WIDTH,
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function boxOf(this: HTMLElement): DOMRect {
        return this.getAttribute("role") === "tooltip"
          ? boxAt(panelLeft, PANEL_WIDTH)
          : boxAt(0, 0);
      },
    );
    render(
      <ProgressBar
        label="Health"
        value="146 / 400"
        fraction={0.365}
        breakdown={{
          title: "Health · last 30 days",
          rows: [{ label: "Sleep", value: "78 / 100" }],
        }}
      />,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("moves back inside when it would pass the right edge", () => {
    panelLeft = 256;

    const panel = openHealth();

    expect(panel.style.getPropertyValue(VIEWPORT_SHIFT_PROPERTY)).toBe(
      `${String(PHONE_WIDTH - MARGIN - PANEL_WIDTH - 256)}px`,
    );
  });

  it("stays where it is when it fits", () => {
    panelLeft = 36;

    const panel = openHealth();

    expect(panel.style.getPropertyValue(VIEWPORT_SHIFT_PROPERTY)).toBe("");
  });

  it("is measured again each time it opens", () => {
    panelLeft = 256;
    openHealth();
    fireEvent.blur(screen.getByRole("group", { name: "Health" }));

    panelLeft = 36;
    const panel = openHealth();

    expect(panel.style.getPropertyValue(VIEWPORT_SHIFT_PROPERTY)).toBe("");
  });

  it("is not moved while it has no layout", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      boxAt(0, 0),
    );

    const panel = openHealth();

    expect(panel.style.getPropertyValue(VIEWPORT_SHIFT_PROPERTY)).toBe("");
  });
});
