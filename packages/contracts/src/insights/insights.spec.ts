import { describe, expect, it } from "vitest";
import {
  CHART_WINDOWS,
  INSIGHT_AREAS,
  INSIGHT_CHARTS,
  INSIGHT_CHARTS_BY_AREA,
  INSIGHT_AVERAGE_PERIODS,
  INSIGHT_HISTORY_DAYS,
  INSIGHT_HISTORY_WEEKS,
  INSIGHT_NIGHT_SECONDS,
  FRENCH_INSIGHT_SENTENCE_MAX_LENGTH,
  INSIGHT_SENTENCE_MAX_LENGTH,
  areaInsightsResponseSchema,
  insightSchema,
  insightsPathSchema,
  insightsQuerySchema,
} from "./insights.js";

const record = {
  text: "79 last night, your best in 15 nights",
  parts: [
    { text: "79", figure: true },
    { text: " last night, your best in 15 nights", figure: false },
  ],
  tone: "good",
  rule: "record",
  period: { kind: "day", key: "2026-11-16" },
};

describe("insight constants", () => {
  it("names six areas and fourteen charts, each chart in one area", () => {
    const listed = INSIGHT_AREAS.flatMap(
      (area) => INSIGHT_CHARTS_BY_AREA[area],
    );

    expect(INSIGHT_AREAS).toHaveLength(6);
    expect(INSIGHT_CHARTS).toHaveLength(14);
    expect([...listed].sort()).toEqual([...INSIGHT_CHARTS].sort());
  });

  it("reads one year of history and keeps sentences within sixty characters, eighty in French", () => {
    expect(INSIGHT_HISTORY_DAYS).toBe(365);
    expect(INSIGHT_HISTORY_WEEKS).toBe(52);
    expect(INSIGHT_SENTENCE_MAX_LENGTH).toBe(60);
    expect(FRENCH_INSIGHT_SENTENCE_MAX_LENGTH).toBe(80);
  });

  it("averages the latest thirty periods, and the nights of three to twelve hours, nine at most", () => {
    expect(INSIGHT_AVERAGE_PERIODS).toBe(30);
    expect(INSIGHT_NIGHT_SECONDS).toEqual({
      minimum: 3 * 3600,
      maximum: 12 * 3600,
      cap: 9 * 3600,
    });
  });

  it("gives the window of every chart", () => {
    expect(CHART_WINDOWS).toEqual({
      sleepNights: 30,
      stepsDays: 30,
      runningWeeks: 12,
      restingHeartRateDays: 90,
      stressDays: 30,
      drinksWeeks: 12,
      drinksDays: 30,
      gymVolumeWeeks: 12,
    });
  });
});

describe("insightsPathSchema and insightsQuerySchema", () => {
  it("accepts an area that has charts and refuses the others", () => {
    expect(insightsPathSchema.parse({ area: "sleep" })).toEqual({
      area: "sleep",
    });
    expect(insightsPathSchema.safeParse({ area: "social" }).success).toBe(
      false,
    );
    expect(insightsPathSchema.safeParse({ area: "learning" }).success).toBe(
      false,
    );
  });

  it("takes an optional calendar date", () => {
    expect(insightsQuerySchema.parse({})).toEqual({});
    expect(insightsQuerySchema.parse({ date: "2026-11-16" })).toEqual({
      date: "2026-11-16",
    });
    expect(insightsQuerySchema.safeParse({ date: "16/11/2026" }).success).toBe(
      false,
    );
    expect(
      insightsQuerySchema.safeParse({ date: "2026-11-16", days: 30 }).success,
    ).toBe(false);
  });
});

describe("insightSchema", () => {
  it("accepts a sentence with its parts, tone, rule and period", () => {
    expect(insightSchema.parse(record)).toEqual(record);
  });

  it("accepts a week as the period", () => {
    const week = { ...record, period: { kind: "week", key: "2026-W46" } };

    expect(insightSchema.parse(week)).toEqual(week);
  });

  it("refuses a sentence longer than the longest one of any language", () => {
    expect(
      insightSchema.safeParse({ ...record, text: "x".repeat(80) }).success,
    ).toBe(true);
    expect(
      insightSchema.safeParse({ ...record, text: "x".repeat(81) }).success,
    ).toBe(false);
  });

  it("refuses an empty sentence, no part, and an unknown tone or rule", () => {
    expect(insightSchema.safeParse({ ...record, text: "" }).success).toBe(
      false,
    );
    expect(insightSchema.safeParse({ ...record, parts: [] }).success).toBe(
      false,
    );
    expect(insightSchema.safeParse({ ...record, tone: "great" }).success).toBe(
      false,
    );
    expect(insightSchema.safeParse({ ...record, rule: "trend" }).success).toBe(
      false,
    );
  });
});

describe("areaInsightsResponseSchema", () => {
  it("lists the charts of an area, with or without a sentence", () => {
    const response = {
      area: "sleep",
      date: "2026-11-16",
      charts: [
        { chart: "sleepScore", exerciseId: null, insight: record },
        { chart: "sleepStages", exerciseId: null, insight: null },
      ],
    };

    expect(areaInsightsResponseSchema.parse(response)).toEqual(response);
  });

  it("names the exercise of a gym volume chart", () => {
    const response = {
      area: "gym",
      date: "2026-11-16",
      charts: [{ chart: "gymVolume", exerciseId: 4, insight: null }],
    };

    expect(areaInsightsResponseSchema.parse(response)).toEqual(response);
    expect(
      areaInsightsResponseSchema.safeParse({
        ...response,
        charts: [{ chart: "gymVolume", exerciseId: 0, insight: null }],
      }).success,
    ).toBe(false);
  });

  it("refuses an unknown chart and an unknown field", () => {
    expect(
      areaInsightsResponseSchema.safeParse({
        area: "sleep",
        date: "2026-11-16",
        charts: [{ chart: "naps", exerciseId: null, insight: null }],
      }).success,
    ).toBe(false);
    expect(
      areaInsightsResponseSchema.safeParse({
        area: "sleep",
        date: "2026-11-16",
        charts: [],
        window: 30,
      }).success,
    ).toBe(false);
  });
});
