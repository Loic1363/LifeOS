import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MilestoneCard } from "../MilestoneCard/MilestoneCard";
import { fittingRowCount, SUBPIXEL_TOLERANCE } from "./fitting-rows";

const ROW_HEIGHT = 28;
const FIRST_ROW_BOTTOM = 40;

const HIGHLIGHTS = [
  { key: "lowest-weight", title: "Lowest weight", value: "99.4 kg" },
  { key: "longest-run", title: "Longest run", value: "10 km" },
  { key: "best-running-week", title: "Best running week", value: "26.1 km" },
  { key: "best-sleep", title: "Best sleep score in 30 nights", value: "88" },
];

const CARD = {
  label: "Next milestone",
  milestone: {
    marker: "body" as const,
    title: "Under 100 kg",
    fraction: 0.8,
    valueText: "1 kg to go",
    detail: "1 kg to go",
  },
  highlightsLabel: "Records",
  highlights: HIGHLIGHTS,
  empty: "No milestone or record yet",
};

let regionBottom = 0;
let resized: (() => void) | null = null;

function rectWithBottom(bottom: number): DOMRect {
  return {
    bottom,
    top: bottom - ROW_HEIGHT,
    left: 0,
    right: 0,
    width: 0,
    height: ROW_HEIGHT,
    x: 0,
    y: bottom - ROW_HEIGHT,
    toJSON: () => ({}),
  };
}

function geometry(this: HTMLElement): DOMRect {
  if (this.tagName === "LI") {
    const index = [...(this.parentElement?.children ?? [])].indexOf(this);
    return rectWithBottom(FIRST_ROW_BOTTOM + index * ROW_HEIGHT);
  }
  if (this.dataset["fit"] === "space") {
    return rectWithBottom(regionBottom);
  }
  return rectWithBottom(0);
}

class FakeResizeObserver {
  readonly observed = new Set<Element>();

  constructor(callback: () => void) {
    resized = callback;
  }

  observe(element: Element): void {
    this.observed.add(element);
  }

  disconnect(): void {
    this.observed.clear();
  }
}

function shownTitles(): readonly string[] {
  return screen
    .getAllByRole("listitem", { hidden: true })
    .filter((row) => row.getAttribute("data-shown") !== "false")
    .map((row) => row.textContent);
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    geometry,
  );
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resized = null;
});

describe("fittingRowCount", () => {
  it("counts the leading rows that end inside the limit", () => {
    expect(fittingRowCount(100, [40, 68, 96, 124])).toBe(3);
    expect(fittingRowCount(100, [40, 68, 101, 90])).toBe(2);
  });

  it("forgives the rounding of a subpixel layout, and nothing more", () => {
    expect(fittingRowCount(96, [96 + SUBPIXEL_TOLERANCE])).toBe(1);
    expect(fittingRowCount(96, [97])).toBe(0);
  });

  it("is zero when the first row does not fit, and every row when all do", () => {
    expect(fittingRowCount(30, [40, 68])).toBe(0);
    expect(fittingRowCount(500, [40, 68])).toBe(2);
    expect(fittingRowCount(500, [])).toBe(0);
  });
});

describe("the records of a milestone card in the space left", () => {
  it("shows only the rows that fit entirely, in their order", () => {
    regionBottom = FIRST_ROW_BOTTOM + 2 * ROW_HEIGHT + 10;
    render(<MilestoneCard {...CARD} highlightsFit="space" />);

    expect(shownTitles()).toEqual([
      "Lowest weight 99.4 kg",
      "Longest run 10 km",
      "Best running week 26.1 km",
    ]);
    expect(screen.getByRole("heading", { name: "Records" })).toBeVisible();
  });

  it("hides the records and their heading when not one row fits, and keeps the milestone", () => {
    regionBottom = FIRST_ROW_BOTTOM - 1;
    const { container } = render(
      <MilestoneCard {...CARD} highlightsFit="space" />,
    );

    expect(shownTitles()).toEqual([]);
    expect(container.querySelector('[data-fit="space"]')).toHaveAttribute(
      "data-empty",
      "true",
    );
    expect(screen.getByText("Under 100 kg")).toBeVisible();
  });

  it("measures again when the space changes", () => {
    regionBottom = FIRST_ROW_BOTTOM;
    render(<MilestoneCard {...CARD} highlightsFit="space" />);
    expect(shownTitles()).toEqual(["Lowest weight 99.4 kg"]);

    regionBottom = FIRST_ROW_BOTTOM + 3 * ROW_HEIGHT;
    act(() => {
      resized?.();
    });

    expect(shownTitles()).toHaveLength(4);
  });

  it("shows every record, unmarked, by default", () => {
    regionBottom = 0;
    const { container } = render(<MilestoneCard {...CARD} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(container.querySelector("[data-shown]")).toBeNull();
    expect(container.querySelector("[data-fit]")).toBeNull();
    expect(container.firstElementChild).not.toHaveAttribute(
      "data-highlights-fit",
    );
  });
});
