import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rulesOf } from "../../../test/css-rules";
import { defaultTheme, studioTabsLookOf } from "../../style";
import { ThemeProvider } from "../theme/ThemeProvider";
import marks from "./chart-marks.module.css?raw";
import { StudioScope } from "./StudioScope";
import ranges from "./tabs/NightRanges.module.css?raw";
import minis from "./tabs/SleepMinis.module.css?raw";

function bodyOf(css: string, selector: string): string {
  return rulesOf(css).find((rule) => rule.selector === selector)?.body ?? "";
}

describe("the accent of a Studio tab page", () => {
  it("draws a late night in the accent of the page, not in the color of deep sleep", () => {
    for (const [css, selector] of [
      [marks, '.mark[data-mark="late"]'],
      [ranges, '.range[data-late="true"]'],
      [minis, '.range[data-late="true"]'],
    ] as const) {
      const body = bodyOf(css, selector);
      expect(body).toContain("var(--studio-color-coral)");
      expect(body).not.toContain("stage-deep");
    }
  });

  it("gives a page with an area the accent of that area, and a page without one the coral", () => {
    const { container } = render(
      <ThemeProvider theme={defaultTheme}>
        <StudioScope look="tabs" area="sleep">
          <span />
        </StudioScope>
        <StudioScope look="tabs">
          <span />
        </StudioScope>
      </ThemeProvider>,
    );
    const scopes = [...container.querySelectorAll<HTMLElement>("[style]")]
      .map((scope) => scope.style.getPropertyValue("--studio-color-coral"))
      .filter((value) => value !== "");

    expect(scopes).toEqual([
      studioTabsLookOf(defaultTheme, "sleep").colors.coral,
      studioTabsLookOf(defaultTheme).colors.coral,
    ]);
    expect(scopes[0]).not.toBe(scopes[1]);
  });
});
