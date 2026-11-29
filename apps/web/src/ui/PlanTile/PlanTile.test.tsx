import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlanTile } from "./PlanTile";

describe("PlanTile", () => {
  it("shows the title, the value, the detail and the mark of its state", () => {
    render(
      <PlanTile
        tone="home"
        title="Vacuum"
        value="Any time of the day"
        detail="By Fri 20 Nov at the latest"
        state="planned"
        stateLabel="Planned"
      />,
    );
    const tile = screen.getByRole("article");

    expect(
      within(tile).getByRole("heading", { level: 3, name: "Vacuum" }),
    ).toBeInTheDocument();
    expect(within(tile).getByText("Any time of the day")).toBeInTheDocument();
    expect(
      within(tile).getByText("By Fri 20 Nov at the latest"),
    ).toBeInTheDocument();
    expect(within(tile).getByRole("img", { name: "Planned" })).toHaveAttribute(
      "data-state",
      "planned",
    );
    expect(tile).toHaveAttribute("data-tone", "home");
    expect(tile).toHaveAttribute("data-state", "planned");
    expect(tile).toHaveAttribute("data-flagged", "false");
  });

  it("is flagged when asked, and carries its actions", () => {
    render(
      <PlanTile
        tone="gym"
        title="Home routine"
        value="Due since 2 days"
        state="missed"
        stateLabel="Missed"
        flagged
        actions={<button type="button">Done</button>}
      />,
    );
    const tile = screen.getByRole("article");

    expect(tile).toHaveAttribute("data-flagged", "true");
    expect(tile).toHaveAttribute("data-tone", "gym");
    expect(within(tile).getByRole("button", { name: "Done" })).toBeDefined();
    expect(tile.querySelectorAll("p")).toHaveLength(1);
  });
});
