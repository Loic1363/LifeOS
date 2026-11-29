import { describe, expect, it } from "vitest";
import { defaultTheme, toCustomProperties } from "../../style";
import guideStyles from "./style-guide.module.css?raw";

function ruleOf(selector: string): string {
  const start = guideStyles.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return guideStyles.slice(start, guideStyles.indexOf("}", start));
}

const properties = toCustomProperties(defaultTheme);

describe("the section list of the style guide", () => {
  it("sticks one gutter below the top bar, never under it", () => {
    const menu = ruleOf(".menu");

    expect(menu).toContain("position: sticky;");
    expect(menu).toContain("top: var(--sticky-top);");
    expect(properties["--sticky-top-regular"]).toBe("80px");
    expect(properties["--sticky-top-wide"]).toBe("88px");
  });

  it("scrolls on its own when it is taller than the window, keeping the gutter below it", () => {
    const menu = ruleOf(".menu");

    expect(menu).toContain(
      "max-height: calc(100dvh - var(--sticky-top) - var(--page-gutter));",
    );
    expect(menu).toContain("overflow-y: auto;");
    expect(menu).toContain("overscroll-behavior: contain;");
  });

  it("keeps the focus ring of a section inside the list", () => {
    expect(ruleOf(".menuLink:focus-visible")).toContain(
      "outline-offset: calc(-1 * var(--border-focus));",
    );
  });

  it("follows the page on a phone, where it wraps above the section", () => {
    const narrow = ruleOf('[data-layout="narrow"] .menu');

    expect(narrow).toContain("position: static;");
    expect(narrow).toContain("max-height: none;");
    expect(narrow).toContain("overflow-y: visible;");
  });
});
