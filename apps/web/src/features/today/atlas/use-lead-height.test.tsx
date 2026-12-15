import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import railStyles from "./atlas-rail.module.css?raw";
import roadStyles from "./atlas-road.module.css?raw";
import {
  TARGETS_HEIGHT_PROPERTY,
  TOP_HEIGHT_PROPERTY,
  useLeadHeight,
} from "./use-lead-height";

const heights = { top: 549.5, targets: 152.25 };

let resized: (() => void) | null = null;

class FakeResizeObserver {
  constructor(callback: () => void) {
    resized = callback;
  }
  observe(): void {
    return undefined;
  }
  disconnect(): void {
    resized = null;
  }
}

function Frame(): ReactElement {
  const { rail, top, targets } = useLeadHeight();
  return (
    <>
      <div ref={top} data-part="top" />
      <div ref={rail} data-part="rail" />
      <div ref={targets} data-part="targets" />
    </>
  );
}

beforeEach(() => {
  heights.top = 549.5;
  heights.targets = 152.25;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function measured(this: HTMLElement) {
      const height =
        this.dataset["part"] === "top" ? heights.top : heights.targets;
      return { height } as DOMRect;
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the height above the divider of the weekly targets", () => {
  function railStyle(): CSSStyleDeclaration {
    const rail = document.querySelector<HTMLElement>('[data-part="rail"]');
    if (rail === null) {
      throw new Error("The rail is not drawn");
    }
    return rail.style;
  }

  it("is given to the rail to the fraction of a pixel", () => {
    render(<Frame />);

    expect(railStyle().getPropertyValue(TOP_HEIGHT_PROPERTY)).toBe("549.5px");
    expect(railStyle().getPropertyValue(TARGETS_HEIGHT_PROPERTY)).toBe(
      "152.25px",
    );
  });

  it("follows the main column when it changes", () => {
    render(<Frame />);
    heights.top = 600;
    act(() => {
      resized?.();
    });

    expect(railStyle().getPropertyValue(TOP_HEIGHT_PROPERTY)).toBe("600px");
  });
});

describe("the rules that use it", () => {
  const rulesOf = (css: string): readonly string[] =>
    css
      .split("}")
      .map((rule) => rule.trim())
      .filter((rule) => rule !== "");

  it("give the map what is left in the rail, never less than its minimum", () => {
    const rail = railStyles.replaceAll(/\s+/g, " ");

    expect(rail).toContain(
      "min-height: calc( var(--atlas-top-height) + var(--space-10) + var(--atlas-targets-height) );",
    );
    expect(rail).toContain(
      "minmax(calc(var(--size-atlas-road-map-min) + var(--space-3)), 1fr)",
    );
  });

  it("leave a stacked rail, and a day without a map, as they were", () => {
    const changed = [...rulesOf(railStyles), ...rulesOf(roadStyles)].filter(
      (rule) =>
        /grid-row|grid-template-rows|display: contents|var\(--atlas-/.test(
          rule,
        ),
    );

    expect(changed.length).toBeGreaterThan(5);
    for (const rule of changed) {
      expect(rule).toContain('[data-span="split"]');
      expect(rule).toContain('[data-map="true"]');
    }
    expect(roadStyles).toContain("height: var(--size-atlas-road-map);");
  });
});
