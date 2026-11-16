import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { areaNames } from "../../style";
import { DayTile } from "./DayTile";
import tileStyles from "./DayTile.module.css?raw";

function ruleOf(selector: string): string {
  const start = tileStyles.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return tileStyles.slice(start, tileStyles.indexOf("}", start));
}

describe("DayTile", () => {
  it.each(areaNames)("carries the %s area without a colour square", (area) => {
    render(<DayTile area={area} title="Weight" value="101 kg" />);
    const tile = screen.getByRole("article");

    expect(tile).toHaveAttribute("data-area", area);
    expect(tile.querySelector("span")).toBeNull();
    expect(tile.querySelector("svg")).toBeNull();
  });

  it("shows its title, its value and one detail line", () => {
    render(
      <DayTile
        area="sleep"
        title="Sleep"
        value="6 h 11 min"
        detail="01:30 to 07:51"
      />,
    );
    const tile = screen.getByRole("article");

    expect(
      within(tile).getByRole("heading", { name: "Sleep" }),
    ).toBeInTheDocument();
    expect(within(tile).getByText("6 h 11 min")).toBeInTheDocument();
    expect(within(tile).getByText("01:30 to 07:51")).toBeInTheDocument();
    expect(tile).toHaveAttribute("data-state", "filled");
    expect(tile.querySelectorAll("p")).toHaveLength(2);
  });

  it("shows a value alone", () => {
    render(<DayTile area="body" title="Weight" value="101 kg" />);

    expect(screen.getByRole("article").querySelectorAll("p")).toHaveLength(1);
  });

  it("is neutral without an area", () => {
    render(<DayTile title="Mood and energy" value="Mood 4/5" />);

    expect(screen.getByRole("article")).toHaveAttribute("data-area", "neutral");
  });

  it("shows its empty message in place of its value and its detail", () => {
    render(
      <DayTile
        area="learning"
        title="Learning"
        value="2 episodes"
        detail="30 pages"
        empty="Not logged"
      />,
    );
    const tile = screen.getByRole("article");

    expect(tile).toHaveAttribute("data-state", "empty");
    expect(within(tile).getByText("Not logged")).toBeInTheDocument();
    expect(within(tile).queryByText("2 episodes")).not.toBeInTheDocument();
    expect(within(tile).queryByText("30 pages")).not.toBeInTheDocument();
  });

  it("wraps its lines by default and has no tooltip", () => {
    render(<DayTile area="drinks" title="Drinks" value="1 beer · 33 cl" />);
    const tile = screen.getByRole("article");

    expect(tile).toHaveAttribute("data-lines", "wrap");
    expect(tile).not.toHaveAttribute("title");
  });

  it("keeps a long text on single lines, whole in its tooltip", () => {
    const description =
      "Housewarming at Julie and Sacha's new flat on the other side of town";
    render(
      <DayTile
        area="social"
        title="Social"
        value={description}
        detail="21:15 to 00:45 · with Julie, Sacha"
        lines="single"
        tooltip={`${description} · 21:15 to 00:45 · with Julie, Sacha`}
      />,
    );
    const tile = screen.getByRole("article");

    expect(tile).toHaveAttribute("data-lines", "single");
    expect(tile).toHaveAttribute(
      "title",
      `${description} · 21:15 to 00:45 · with Julie, Sacha`,
    );
    expect(tile.querySelectorAll("p")).toHaveLength(2);
    expect(within(tile).getByText(description)).toBeInTheDocument();
  });

  it("is not a control without something to open", () => {
    render(<DayTile area="heart" title="Heart" value="52 to 176 bpm" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("opens from a button that covers the whole tile and is named by what it opens", () => {
    const onOpen = vi.fn();
    render(
      <DayTile
        area="drinks"
        title="Drinks"
        value="1 beer · 33 cl"
        openLabel="Log drinks"
        onOpen={onOpen}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Log drinks" }));

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(ruleOf(".open::after")).toContain("inset: 0");
  });
});

describe("the look of a day tile", () => {
  it("has a 2 px top line in the area colour, a pale tint, no left edge and square top corners", () => {
    const tile = ruleOf(".tile");

    expect(tile).toContain(
      "border-top: var(--border-tile-line) solid var(--tile-line)",
    );
    expect(tile).toContain("background: var(--tile-tint)");
    expect(tile).toContain(
      "border-radius: 0 0 var(--radius-lg) var(--radius-lg)",
    );
    expect(tile).not.toContain("border-left");
    expect(tile).toContain("min-height: var(--size-day-tile)");
  });

  it.each(areaNames)(
    "takes the line of %s from its accent and the tint from its tile tint",
    (area) => {
      const rule = ruleOf(`.tile[data-area="${area}"]`);

      expect(rule).toContain(`--tile-line: var(--color-area-${area}-accent)`);
      expect(rule).toContain(`--tile-tint: var(--color-tile-${area})`);
    },
  );

  it("keeps the hatch, without the coloured line, when nothing is logged", () => {
    const empty = ruleOf('.tile[data-state="empty"]');

    expect(empty).toContain("background: var(--surface-hatched)");
    expect(empty).toContain("border-top-color: transparent");
    expect(tileStyles.indexOf('.tile[data-state="empty"]')).toBeGreaterThan(
      tileStyles.indexOf('.tile[data-area="neutral"]'),
    );
  });

  it("shows the keyboard focus as a ring around the whole tile", () => {
    expect(ruleOf(".tile:has(.open:focus-visible)")).toContain(
      "outline: var(--border-focus) solid var(--color-focus-ring)",
    );
  });

  it("sets the title in grey, the value in medium weight and the detail at 12 px", () => {
    expect(ruleOf(".title")).toContain("font: var(--text-body)");
    expect(ruleOf(".title")).toContain("color: var(--color-text-muted)");
    expect(ruleOf(".value")).toContain("font: var(--text-body-large-strong)");
    expect(ruleOf(".detail")).toContain("font: var(--text-caption)");
  });

  it("wraps its text and never cuts it unless single lines are asked", () => {
    const singleLines = ruleOf('.tile[data-lines="single"] .detail');
    const elsewhere = tileStyles.replace(singleLines, "");

    expect(elsewhere).not.toContain("text-overflow");
    expect(elsewhere).not.toContain("nowrap");
    expect(elsewhere).not.toMatch(/overflow:\s*hidden/);
  });

  it("cuts the value and the detail at one line each, with an ellipsis, when single lines are asked", () => {
    const singleLines = ruleOf('.tile[data-lines="single"] .detail');

    expect(tileStyles).toContain(
      '.tile[data-lines="single"] .value,\n.tile[data-lines="single"] .detail {',
    );
    expect(singleLines).toContain("white-space: nowrap");
    expect(singleLines).toContain("text-overflow: ellipsis");
    expect(singleLines).toContain("overflow: hidden");
    expect(singleLines).toContain("max-width: 100%");
  });
});
