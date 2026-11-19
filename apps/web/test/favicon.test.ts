import { describe, expect, it } from "vitest";
import favicon from "../public/favicon.svg?raw";
import indexPage from "../index.html?raw";
import { defaultTheme } from "../src/style";

describe("favicon", () => {
  it("reproduces the brand mark colors of the light theme", () => {
    expect(favicon).toContain(`fill="${defaultTheme.color.action.primary}"`);
    expect(favicon).toContain(`fill="${defaultTheme.color.text.onPrimary}"`);
  });

  it("draws a rounded square holding one glyph", () => {
    expect(favicon).toContain('viewBox="0 0 20 20"');
    expect(favicon).toContain('rx="6"');
    expect(favicon.match(/<path/g)).toHaveLength(1);
  });

  it("is declared by the page, so no icon is requested by default", () => {
    expect(indexPage).toContain(
      '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    );
  });
});
