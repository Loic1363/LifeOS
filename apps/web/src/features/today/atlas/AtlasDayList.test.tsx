import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dayResponse } from "../../../../test/fake-api";
import type { DayList } from "../day-list";
import { AtlasDayList } from "./AtlasDayList";

const DAY = "2026-12-14";
const LONGEST_DEMO_DETAIL =
  "2 episodes to go, 1 of 3 episodes · ends Sun 20 Dec";

const WATCHED: DayList = {
  groups: [
    {
      key: "watch",
      title: "To watch",
      count: 1,
      lines: [
        {
          key: "period-7@2026-12-20",
          mark: "watch",
          markLabel: "To watch",
          name: "Weekly episodes",
          area: "learning",
          areaLabel: "Learning",
          value: "2 episodes to go",
          context: "1 of 3 episodes · ends Sun 20 Dec",
          progress: { fraction: 1 / 3, text: "1 of 3 episodes" },
        },
      ],
    },
  ],
  emptyNote: "Nothing to do, to watch or done today",
};

function renderListAt(width: number): HTMLElement {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
  render(
    <AtlasDayList
      list={WATCHED}
      agenda={null}
      today={DAY}
      day={dayResponse(DAY)}
      learning={undefined}
      gym={undefined}
      onOpenSection={vi.fn()}
    />,
  );
  return screen.getByRole("listitem", { name: "Weekly episodes" });
}

function detailOfLine(line: HTMLElement): HTMLElement {
  const detail = line.querySelector<HTMLElement>(
    `[title="${LONGEST_DEMO_DETAIL}"]`,
  );
  if (detail === null) {
    throw new Error("The line has no detail");
  }
  return detail;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a long detail of the Atlas day list", () => {
  it("keeps the progress track on the first line at 1000 px and shortens the text with an ellipsis", () => {
    const line = renderListAt(1000);
    const detail = detailOfLine(line);
    const [text, track] = [...detail.children];
    if (text === undefined) {
      throw new Error("The detail has no text");
    }

    expect(screen.getByRole("region", { name: "Monday" })).toHaveAttribute(
      "data-layout",
      "aligned",
    );
    expect(getComputedStyle(detail).flexWrap).toBe("nowrap");
    expect(track).toContainElement(
      within(line).getByRole("progressbar", {
        name: "Progress of Weekly episodes",
      }),
    );
    expect(text).toHaveTextContent(LONGEST_DEMO_DETAIL);
    expect(getComputedStyle(text).whiteSpace).toBe("nowrap");
    expect(getComputedStyle(text).overflow).toBe("hidden");
    expect(getComputedStyle(text).textOverflow).toBe("ellipsis");
  });

  it("keeps the full detail for a hover and for a screen reader", () => {
    const line = renderListAt(1000);

    expect(detailOfLine(line)).toHaveAttribute("title", LONGEST_DEMO_DETAIL);
    expect(line).toHaveTextContent(LONGEST_DEMO_DETAIL);
  });

  it.each([703, 358])(
    "lets the detail wrap under the name at %i px, where it has a row of its own",
    (width) => {
      const detail = detailOfLine(renderListAt(width));
      const [text] = [...detail.children];
      if (text === undefined) {
        throw new Error("The detail has no text");
      }

      expect(getComputedStyle(detail).flexWrap).toBe("wrap");
      expect(getComputedStyle(text).whiteSpace).not.toBe("nowrap");
    },
  );
});
