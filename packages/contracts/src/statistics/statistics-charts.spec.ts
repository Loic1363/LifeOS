import { describe, expect, it } from "vitest";
import {
  STATISTICS_STACKABLE_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  statisticsChartInputSchema,
  statisticsChartOrderInputSchema,
  statisticsChartsResponseSchema,
} from "./statistics-charts.js";
import { STATISTICS_SERIES } from "./statistics-insights.js";

const CHART = {
  title: "Sleep",
  type: "stackedBars",
  series: ["deepSleep", "lightSleep"],
  days: 30,
};

describe("statisticsChartInputSchema", () => {
  it("takes a chart with its own period, or since the start date", () => {
    expect(statisticsChartInputSchema.parse(CHART)).toEqual(CHART);
    expect(
      statisticsChartInputSchema.parse({ ...CHART, days: null }).days,
    ).toBeNull();
  });

  it("trims the title", () => {
    expect(
      statisticsChartInputSchema.parse({ ...CHART, title: " Sleep " }).title,
    ).toBe("Sleep");
  });

  it.each([
    { title: "" },
    { title: "a".repeat(61) },
    { type: "pie" },
    { series: [] },
    { series: ["naps"] },
    { series: STATISTICS_SERIES.slice(0, 5) },
    { days: 60 },
    { days: undefined },
    { position: 1 },
  ])("refuses %j", (change) => {
    expect(
      statisticsChartInputSchema.safeParse({ ...CHART, ...change }).success,
    ).toBe(false);
  });
});

describe("the other chart schemas", () => {
  it("read a list and an order", () => {
    const charts = [{ id: 1, ...CHART }];

    expect(statisticsChartsResponseSchema.parse({ charts })).toEqual({
      charts,
    });
    expect(statisticsChartOrderInputSchema.parse({ chartIds: [2, 1] })).toEqual(
      { chartIds: [2, 1] },
    );
    expect(
      statisticsChartOrderInputSchema.safeParse({ chartIds: [0] }).success,
    ).toBe(false);
  });
});

describe("the series that can be stacked", () => {
  it("share one unit in each stack", () => {
    for (const stack of STATISTICS_STACKABLE_SERIES) {
      expect(
        new Set(stack.map((key) => STATISTICS_UNIT_OF_SERIES[key])).size,
      ).toBe(1);
    }
  });
});
