import { afterEach, describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  NARROW_VIEWPORT_WIDTH,
  WIDE_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { defaultScale } from "../../style";
import todayStyles from "./today.module.css?raw";
import { useDayRowArrangement } from "./use-day-row-arrangement";

const { breakpointsPx } = defaultScale;

function ruleOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return css.slice(start, css.indexOf("}", start));
}

function arrangementAt(width: number): string {
  setViewportWidth(width);
  return renderHook(() => useDayRowArrangement()).result.current;
}

afterEach(() => {
  setViewportWidth(WIDE_VIEWPORT_WIDTH);
});

describe("the arrangement of the day tiles", () => {
  it("is one row from 1800 px wide", () => {
    expect(breakpointsPx.dayRow).toBe(1800);
    expect(arrangementAt(1800)).toBe("row");
    expect(arrangementAt(1920)).toBe("row");
  });

  it("is the grid of three columns from 768 to 1799 px", () => {
    expect(arrangementAt(1799)).toBe("grid");
    expect(arrangementAt(1600)).toBe("grid");
    expect(arrangementAt(1366)).toBe("grid");
    expect(arrangementAt(768)).toBe("grid");
  });

  it("is two columns below 768 px", () => {
    expect(arrangementAt(767)).toBe("pairs");
    expect(arrangementAt(NARROW_VIEWPORT_WIDTH)).toBe("pairs");
  });
});

describe("the day tiles of Today", () => {
  it("sit in a regular grid of three columns, so nine tiles fill three rows and none is alone", () => {
    expect(ruleOf(todayStyles, ".tiles")).toContain(
      "grid-template-columns: repeat(3, minmax(0, 1fr))",
    );
    expect(todayStyles).not.toMatch(/\.tiles \{[^}]*auto-fit/);
  });

  it("become one row where each tile takes the width of its content and a share of what is left", () => {
    expect(ruleOf(todayStyles, '.tiles[data-arrangement="row"]')).toContain(
      "display: flex",
    );
    expect(
      ruleOf(todayStyles, '.tiles[data-arrangement="row"] .tileSlot'),
    ).toContain("flex: 1 1 auto");
    expect(ruleOf(todayStyles, '.tiles[data-arrangement="row"]')).not.toContain(
      "wrap",
    );
  });

  it("cap the width a tile on single lines may claim in the row, so a long text cannot squeeze the others", () => {
    expect(
      ruleOf(
        todayStyles,
        '.tiles[data-arrangement="row"] .tileSlot[data-lines="single"]',
      ),
    ).toMatch(
      /max-width: calc\(\s*var\(--size-day-tile-text-max\) \+ 2 \* var\(--size-day-tile-inset\)\s*\)/,
    );
  });

  it("become two columns on a phone, with the tile that spans both", () => {
    expect(ruleOf(todayStyles, '.tiles[data-arrangement="pairs"]')).toContain(
      "grid-template-columns: repeat(2, minmax(0, 1fr))",
    );
    expect(
      ruleOf(
        todayStyles,
        '.tiles[data-arrangement="pairs"] .tileSlot[data-span="full"]',
      ),
    ).toContain("grid-column: 1 / -1");
  });

  it("are 8 px apart", () => {
    expect(ruleOf(todayStyles, ".tiles")).toContain("gap: var(--space-2)");
  });
});
