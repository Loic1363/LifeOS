import { MoonIcon } from "@solar-icons/react/linear/moon";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { studioTabsSizesPx } from "../../../style";
import { StudioTabs, type StudioTab } from "./StudioTabs";
import { wordsGiveWay } from "./use-words-give-way";

const LEAST = studioTabsSizesPx.tabChartLeast;

describe("wordsGiveWay", () => {
  it("hides the words once the small chart has less than its least width", () => {
    expect(
      wordsGiveWay({ chart: LEAST, unit: 60, space: 4 }, false, LEAST),
    ).toBe(false);
    expect(
      wordsGiveWay({ chart: LEAST - 1, unit: 60, space: 4 }, false, LEAST),
    ).toBe(true);
  });

  it("shows them again only when the chart keeps its least width beside them", () => {
    expect(
      wordsGiveWay({ chart: LEAST + 63, unit: 60, space: 4 }, true, LEAST),
    ).toBe(true);
    expect(
      wordsGiveWay({ chart: LEAST + 64, unit: 60, space: 4 }, true, LEAST),
    ).toBe(false);
  });

  it("never hides a tab without words", () => {
    expect(wordsGiveWay({ chart: 0, unit: 0, space: 0 }, false, LEAST)).toBe(
      false,
    );
  });
});

const TAB: StudioTab = {
  key: "duration",
  label: "Duration",
  href: "/x",
  glyph: MoonIcon,
  value: "6 h 31",
  unit: "avg 7 nights",
  accent: "coral",
  chart: <span data-part="small-chart" />,
};

interface Widths {
  tab: number;
  reading: number;
  value: number;
  chart: number;
}

const UNIT_WIDTH = 80;

let widths: Widths = { tab: 0, reading: 0, value: 0, chart: 0 };
let resize: () => void = () => undefined;

function widthOf(element: Element): number {
  const tab = element.closest('[role="tab"]');
  if (element === tab) {
    return widths.tab;
  }
  if (element === tab?.lastElementChild) {
    return widths.chart;
  }
  const unit = tab?.querySelector('[data-part="tab-unit"]');
  if (element === unit) {
    return UNIT_WIDTH;
  }
  if (element === unit?.parentElement) {
    return widths.reading;
  }
  return element === unit?.parentElement?.firstElementChild ? widths.value : 0;
}

function renderTab(): HTMLElement {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return { width: widthOf(this), height: 10 } as DOMRect;
    },
  );
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.dataset["part"] === "tab-unit" ? UNIT_WIDTH : 0;
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  render(
    <StudioTabs
      title="Sleep"
      subtitle="Night"
      label="Sleep sections"
      tabs={[TAB]}
      current="duration"
      onOpen={vi.fn()}
    >
      {() => null}
    </StudioTabs>,
  );
  return screen.getByText("avg 7 nights");
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the words beside the value of a tab", () => {
  it("stay while the small chart keeps its least width", () => {
    widths = { tab: 400, reading: 160, value: 76, chart: 150 };

    expect(renderTab()).toHaveAttribute("data-quiet", "false");
  });

  it("give way first in a narrow tab, and are still read by screen readers", () => {
    widths = { tab: 240, reading: 160, value: 76, chart: LEAST - 10 };
    const unit = renderTab();

    expect(unit).toHaveAttribute("data-quiet", "true");
    expect(screen.getByRole("tab")).toHaveTextContent(
      "Duration 6 h 31 avg 7 nights",
    );
  });

  it("come back when the tab is wide again", () => {
    widths = { tab: 240, reading: 160, value: 76, chart: LEAST - 10 };
    const unit = renderTab();

    widths = { ...widths, tab: 500, reading: 80, chart: LEAST + 120 };
    act(() => {
      resize();
    });

    expect(unit).toHaveAttribute("data-quiet", "false");
  });
});
