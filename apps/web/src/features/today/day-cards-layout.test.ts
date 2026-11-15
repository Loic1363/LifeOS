import { describe, expect, it } from "vitest";
import { lightTheme } from "../../style";
import entryCardStyles from "../../ui/EntryCard/EntryCard.module.css?raw";
import todayStyles from "./today.module.css?raw";

function ruleOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return css.slice(start, css.indexOf("}", start));
}

describe("the day cards of Today", () => {
  it("sit in a regular grid of three columns, so nine cards fill three rows", () => {
    expect(ruleOf(todayStyles, ".cards")).toContain(
      "grid-template-columns: repeat(3, minmax(0, 1fr))",
    );
    expect(todayStyles).not.toContain("repeat(7,");
    expect(todayStyles).not.toMatch(/\.cards \{[^}]*auto-fit/);
  });

  it("keep one column in the narrow layout", () => {
    expect(ruleOf(todayStyles, '[data-layout="narrow"] .cards')).toContain(
      "grid-template-columns: minmax(0, 1fr)",
    );
  });
});

describe("the Mood and energy day card", () => {
  it("takes its tint and its edge from the neutral card tokens", () => {
    const neutral = ruleOf(entryCardStyles, '.card[data-area="neutral"]');

    expect(neutral).toContain("--entry-edge: var(--color-card-neutral-edge)");
    expect(neutral).toContain("--entry-tint: var(--color-card-neutral-tint)");
    expect(neutral).not.toContain("outline");
    expect(lightTheme.color.card.neutral.tint).not.toBe(
      lightTheme.color.surface.raised,
    );
  });

  it("keeps the hatch when nothing is logged", () => {
    expect(ruleOf(entryCardStyles, '.card[data-state="empty"]')).toContain(
      "background: var(--surface-hatched)",
    );
    expect(
      entryCardStyles.indexOf('.card[data-state="empty"]'),
    ).toBeGreaterThan(entryCardStyles.indexOf('.card[data-area="neutral"]'));
  });
});
