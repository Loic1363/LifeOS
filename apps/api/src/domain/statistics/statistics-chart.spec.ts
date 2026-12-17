import { describe, expect, it } from "vitest";
import {
  type ChartDraft,
  createChartDetails,
  reorderedChartIds,
} from "./statistics-chart.js";

const SLEEP: ChartDraft = {
  title: "Sleep",
  type: "stackedBars",
  series: ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
  period: 30,
};

function problemsOf(draft: ChartDraft): readonly string[] {
  const details = createChartDetails(draft);
  return details.ok
    ? []
    : details.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
}

describe("createChartDetails", () => {
  it("keeps the series in their order and tidies the title", () => {
    expect(createChartDetails({ ...SLEEP, title: "  My   nights " })).toEqual({
      ok: true,
      value: { ...SLEEP, title: "My nights" },
    });
  });

  it("keeps a period since the start date", () => {
    expect(createChartDetails({ ...SLEEP, period: null })).toMatchObject({
      value: { period: null },
    });
  });

  it.each(["", "   ", "a".repeat(61)])("refuses the title %j", (title) => {
    expect(problemsOf({ ...SLEEP, title })).toEqual([
      "title must be between 1 and 60 characters",
    ]);
  });

  it("names the series it does not know", () => {
    expect(
      problemsOf({ ...SLEEP, series: ["deepSleep", "naps", "toString"] }),
    ).toEqual(["series must be known series, not naps, toString"]);
  });

  it("says why the series do not fit the type", () => {
    expect(problemsOf({ ...SLEEP, series: ["steps", "coffee"] })).toEqual([
      "series must be parts of one whole for stacked bars, such as the sleep phases",
    ]);
  });
});

describe("reorderedChartIds", () => {
  it("takes every chart once, in any order", () => {
    expect(reorderedChartIds([1, 2, 3], [3, 1, 2])).toEqual({
      ok: true,
      value: [3, 1, 2],
    });
    expect(reorderedChartIds([], [])).toEqual({ ok: true, value: [] });
  });

  it.each([[[1, 2]], [[1, 2, 2]], [[1, 2, 4]], [[1, 2, 3, 4]], [[]]])(
    "refuses %j for the charts 1, 2 and 3",
    (requested) => {
      expect(reorderedChartIds([1, 2, 3], requested)).toEqual({
        ok: false,
        issues: [
          { path: ["chartIds"], message: "must name every chart exactly once" },
        ],
      });
    },
  );
});
