import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DotColumns } from "./DotColumns";
import { dotLayoutOf, dotsOf, fullColumnOf } from "./dot-stacks";
import type { TrackColumn } from "./TrackColumns";

const partsNamed = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
];

const marksIn = (element: HTMLElement | undefined): readonly string[] =>
  [...(element?.querySelectorAll<HTMLElement>("[data-mark]") ?? [])].map(
    (dot) => dot.dataset["mark"] ?? "",
  );

const countOf = (marks: readonly string[], mark: string): number =>
  marks.filter((each) => each === mark).length;

describe("the dots of a week", () => {
  it("fill one column up to the limit, and go on beside it above the limit", () => {
    expect(fullColumnOf(7)).toBe(7);
    expect(dotsOf(3, 4)).toEqual([
      "dot-drink",
      "dot-drink",
      "dot-drink",
      "dot-empty",
    ]);
    const heavy = dotsOf(34, 7);
    expect(heavy).toHaveLength(34);
    expect(countOf(heavy, "dot-drink")).toBe(7);
    expect(countOf(heavy, "dot-over")).toBe(27);
  });

  it("count on columns of seven without a limit, or with one too low to draw", () => {
    expect([undefined, 0, 2].map(fullColumnOf)).toEqual([7, 7, 7]);
    expect(countOf(dotsOf(9, undefined), "dot-drink")).toBe(9);
    expect(countOf(dotsOf(9, 2), "dot-over")).toBe(7);
    expect(countOf(dotsOf(1, 0), "dot-over")).toBe(1);
  });

  it("stay inside the width, a heavy week taking more of it", () => {
    for (const [width, gap, leastSlot] of [
      [1114, 10, 44],
      [358, 5, 18],
    ] as const) {
      const layout = dotLayoutOf([3, 34, 33, 0], 7, { width, gap, leastSlot });
      const used = layout.slots.reduce((sum, slot) => sum + slot, 3 * gap);

      expect(used).toBeCloseTo(width);
      expect(layout.slots[1]).toBeGreaterThan(layout.slots[0] ?? 0);
      expect(layout.slots[1]).toBeGreaterThanOrEqual(5 * layout.pitch);
      expect(layout.centers[0]).toBeCloseTo((layout.slots[0] ?? 0) / 2);
    }
    const crowded = dotLayoutOf(
      Array.from({ length: 12 }, () => 50),
      7,
      {
        width: 358,
        gap: 5,
        leastSlot: 18,
      },
    );
    expect(crowded.pitch).toBe(3);
  });
});

const WEEKS: readonly TrackColumn[] = [
  ["W44", 8, undefined],
  ["W45", 5, "highlighted"],
  ["W46", 1, "in-progress"],
].map(([key, value, state]) => ({
  key: String(key),
  label: String(key),
  title: `${String(key)} · days`,
  value: Number(value),
  valueLabel: String(value),
  valueText: `${String(value)} drinks`,
  state: state as TrackColumn["state"],
}));

const chart = (columns = WEEKS) => (
  <DotColumns
    title="Drinks per week"
    summary="A summary."
    columns={columns}
    limit={6}
    legend={{
      label: "Meaning of the dots",
      entries: [{ marks: ["dot-drink"], label: "One drink" }],
    }}
    markedKey="W45"
    inProgressLabel="in progress"
    emptyMessage="Not enough weeks yet"
  />
);

describe("DotColumns", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws one dot a drink, with the number and the week under them", () => {
    render(chart());
    const columns = partsNamed("dot-column");

    expect(
      columns.map((column) => {
        const marks = marksIn(column);
        return ["dot-drink", "dot-over", "dot-empty"].map((mark) =>
          countOf(marks, mark),
        );
      }),
    ).toEqual([
      [6, 2, 0],
      [5, 0, 1],
      [1, 0, 5],
    ]);
    expect(columns.map((column) => column.textContent)).toEqual([
      "8W44",
      "5W45",
      "1W46in progress",
    ]);
    expect(columns[1]).toContainElement(
      partsNamed("insight-marker")[0] ?? null,
    );
    expect(
      screen.getByRole("list", { name: "Meaning of the dots" }),
    ).toHaveTextContent("One drink");
  });

  it("says itself in a summary and reads week by week with the keyboard", () => {
    render(chart());
    const reader = screen.getByRole("slider", {
      name: "Drinks per week, week by week",
    });

    expect(reader).toHaveAccessibleDescription("A summary.");
    fireEvent.focus(reader);
    fireEvent.keyDown(reader, { key: "ArrowLeft" });
    expect(reader).toHaveAttribute("aria-valuetext", "W45 · days: 5 drinks");
    expect(screen.getByText("5 drinks")).toBeInTheDocument();
  });

  it("drops the oldest weeks that the width cannot hold whole, never the current one", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    render(chart());

    expect(
      partsNamed("dot-column").map((column) => column.textContent),
    ).toEqual(["5W45", "1W46in progress"]);

    cleanup();
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(20);
    render(chart());

    expect(
      partsNamed("dot-column").map((column) => column.textContent),
    ).toEqual(["1W46in progress"]);
  });

  it("says when there is too little to draw", () => {
    render(chart(WEEKS.slice(0, 1)));

    expect(screen.getByText("Not enough weeks yet")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
