import { describe, expect, it } from "vitest";
import {
  STATISTICS_SERIES,
  statisticsInsightsQuerySchema,
  statisticsInsightsResponseSchema,
} from "./statistics-insights.js";

const WEEKDAYS = Array.from({ length: 7 }, (_, index) => ({
  average: index === 6 ? null : 1.5,
  days: index === 6 ? 2 : 12,
}));

const ANSWER = {
  days: 90,
  from: "2026-09-17",
  to: "2026-12-15",
  series: [
    {
      key: "alcoholicDrinks",
      area: "drinks",
      unit: "drinks",
      values: [0, null, 3],
      averages: [null, 1, 1.5],
      weekdays: WEEKDAYS,
    },
  ],
  links: [
    {
      first: "alcoholicDrinks",
      second: "sleepScore",
      direction: "opposite",
      strength: "clear",
      delay: "nextNight",
      days: 84,
      text: "More alcoholic drinks go with a lower sleep score",
      delayText: "the next night",
    },
  ],
  readiness: { state: "enough", pairedDays: 89, daysNeeded: 0 },
  sentences: {
    day: "Over the last 90 days, more steps go with more energy the same day.",
    week: null,
    readiness: { state: "enough", pairedDays: 89, daysNeeded: 0 },
  },
};

describe("statisticsInsightsQuerySchema", () => {
  it("takes 30, 90 or 365 days, and 90 when nothing is asked", () => {
    expect(statisticsInsightsQuerySchema.parse({})).toEqual({ days: 90 });
    for (const days of [30, 90, 365]) {
      expect(
        statisticsInsightsQuerySchema.parse({ days: String(days) }),
      ).toEqual({ days });
    }
  });

  it.each([
    ["another length", { days: "60" }],
    ["an empty length", { days: "" }],
    ["a decimal form", { days: "30.0" }],
    ["an unknown parameter", { days: "30", date: "2026-12-15" }],
  ])("refuses %s", (_, query) => {
    expect(statisticsInsightsQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe("statisticsInsightsResponseSchema", () => {
  it("knows nineteen series, each once", () => {
    expect(STATISTICS_SERIES).toHaveLength(19);
    expect(new Set(STATISTICS_SERIES).size).toBe(19);
  });

  it("accepts a full answer, and daily values without averages", () => {
    expect(statisticsInsightsResponseSchema.parse(ANSWER)).toEqual(ANSWER);
    const daily = {
      ...ANSWER,
      days: 30,
      series: ANSWER.series.map((series) => ({ ...series, averages: null })),
    };
    expect(statisticsInsightsResponseSchema.parse(daily)).toEqual(daily);
  });

  it.each([
    ["another period", { days: 60 }],
    [
      "a link under the minimum number of days",
      { links: ANSWER.links.map((link) => ({ ...link, days: 20 })) },
    ],
    [
      "a week without its seven days",
      {
        series: ANSWER.series.map((series) => ({
          ...series,
          weekdays: WEEKDAYS.slice(1),
        })),
      },
    ],
    ["an empty sentence", { sentences: { ...ANSWER.sentences, day: "" } }],
    ["an extra field", { advice: "Sleep more" }],
  ])("refuses %s", (_, change) => {
    expect(
      statisticsInsightsResponseSchema.safeParse({ ...ANSWER, ...change })
        .success,
    ).toBe(false);
  });
});
