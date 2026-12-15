import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DayBars, type DayBar } from "./DayBars";

function bar(key: string, value: number, highlighted = false): DayBar {
  return {
    key,
    label: key,
    text: `${key}, ${String(value)} km`,
    value,
    highlighted,
  };
}

function heights(): readonly string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-part="bar"]')].map(
    (element) => element.style.getPropertyValue("--bar-height"),
  );
}

describe("DayBars", () => {
  it("draws one bar per day against the highest, and says each value", () => {
    render(
      <DayBars
        label="Week 50"
        bars={[bar("Mon", 80), bar("Tue", 40, true), bar("Wed", 0)]}
      />,
    );
    const days = within(
      screen.getByRole("list", { name: "Week 50" }),
    ).getAllByRole("listitem");

    expect(heights()).toEqual(["100%", "50%", "0%"]);
    expect(days.map((day) => day.getAttribute("aria-label"))).toEqual([
      "Mon, 80 km",
      "Tue, 40 km",
      "Wed, 0 km",
    ]);
    expect(days.map((day) => day.getAttribute("data-highlighted"))).toEqual([
      "false",
      "true",
      "false",
    ]);
  });

  it("stays on its line when every day is empty", () => {
    render(<DayBars label="Week" bars={[bar("Mon", 0), bar("Tue", 0)]} />);

    expect(heights()).toEqual(["0%", "0%"]);
  });
});
