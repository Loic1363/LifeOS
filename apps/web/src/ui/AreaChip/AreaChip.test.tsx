import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { areaNames } from "../../style";
import { AreaChip } from "./AreaChip";
import chipStyles from "./AreaChip.module.css?raw";

describe("AreaChip", () => {
  it("shows the colour square of its area and its label", () => {
    render(<AreaChip area="gym" label="Gym" />);
    const chip = screen.getByText("Gym").parentElement;

    expect(chip).toHaveAttribute("data-area", "gym");
    expect(chip?.firstElementChild).toHaveAttribute("data-area", "gym");
    expect(chip).toHaveAttribute("data-narrow", "full");
  });

  it("can keep only its square on a phone, the label staying readable by a screen reader", () => {
    render(<AreaChip area="home" label="Home" squareOnlyWhenNarrow />);

    expect(screen.getByText("Home").parentElement).toHaveAttribute(
      "data-narrow",
      "square",
    );
    expect(chipStyles).toMatch(
      /\[data-layout="narrow"\] \.chip\[data-narrow="square"\] \.label \{[^}]*clip-path: inset\(50%\)/,
    );
  });

  it("takes the tint and the edge colour of every area, of home and of the neutral day", () => {
    for (const area of areaNames) {
      expect(chipStyles).toContain(
        `--chip-tint: var(--color-area-${area}-tint);`,
      );
      expect(chipStyles).toContain(
        `--chip-text: var(--color-area-${area}-edge);`,
      );
    }
    expect(chipStyles).toContain("--chip-tint: var(--color-home-tint);");
    expect(chipStyles).toContain("--chip-text: var(--color-home-edge);");
    expect(chipStyles).toContain(
      "--chip-tint: var(--color-card-neutral-tint);",
    );
  });
});
