import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MiniColumns, MINI_ROWS, type MiniColumn } from "./MiniColumns";

const DAYS: readonly MiniColumn[] = Array.from({ length: 14 }, (_, index) => ({
  key: `day-${String(index)}`,
  lit: index % MINI_ROWS,
  current: index === 13,
}));

function roomOf(width: number, height: number): DOMRect {
  return {
    left: 0,
    right: width,
    width,
    top: 0,
    bottom: height,
    height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  };
}

function shownIn(container: HTMLElement): readonly string[] {
  return [
    ...container.querySelectorAll<HTMLElement>(
      '[data-part="mini-columns"] > *',
    ),
  ].map(
    (column) =>
      `${String(column.querySelectorAll('[data-lit="true"]').length)}${
        column.dataset["current"] === "true" ? "*" : ""
      }`,
  );
}

describe("the small chart of a tab", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows only the newest whole columns that its room holds", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(69.5, 47),
    );

    const { container } = render(<MiniColumns tone="amount" columns={DAYS} />);

    expect(shownIn(container)).toEqual(["2", "3", "4", "0", "1", "2", "3*"]);
    expect(container.querySelectorAll("[data-wave-step]")).toHaveLength(
      7 * MINI_ROWS,
    );
  });

  it("starts its wave at the oldest column it shows", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(27, 47),
    );

    const { container } = render(<MiniColumns tone="drinks" columns={DAYS} />);
    const steps = [
      ...container.querySelectorAll<HTMLElement>("[data-wave-step]"),
    ].map((square) => Number(square.dataset["waveStep"]));

    expect(shownIn(container)).toEqual(["1", "2", "3*"]);
    expect(steps.slice(0, MINI_ROWS)).toEqual([0, 1, 2, 3, 4]);
  });

  it("gives way to the value of its tab when not one column fits", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      roomOf(6, 47),
    );

    const { container } = render(<MiniColumns tone="amount" columns={DAYS} />);

    expect(shownIn(container)).toEqual([]);
  });

  it("keeps every column while it has no layout", () => {
    const { container } = render(<MiniColumns tone="amount" columns={DAYS} />);

    expect(shownIn(container)).toHaveLength(14);
  });
});
