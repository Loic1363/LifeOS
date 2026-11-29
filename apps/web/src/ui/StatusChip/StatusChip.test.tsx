import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusChip } from "./StatusChip";
import chipStyles from "./StatusChip.module.css?raw";

describe("StatusChip", () => {
  it("is neutral unless a tone is given", () => {
    render(<StatusChip>Ends tomorrow</StatusChip>);

    expect(screen.getByText("Ends tomorrow")).toHaveAttribute(
      "data-tone",
      "neutral",
    );
  });

  it.each(["ok", "warning", "problem"] as const)(
    "takes the text and the surface of the %s status",
    (tone) => {
      render(<StatusChip tone={tone}>Chip</StatusChip>);

      expect(screen.getByText("Chip")).toHaveAttribute("data-tone", tone);
      expect(chipStyles).toContain(
        `background: var(--color-status-${tone}-surface);`,
      );
      expect(chipStyles).toContain(`color: var(--color-status-${tone}-text);`);
    },
  );
});
