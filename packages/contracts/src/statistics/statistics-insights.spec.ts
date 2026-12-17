import { describe, expect, it } from "vitest";
import {
  STATISTICS_AREAS,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_SERIES,
  statisticsInsightsQuerySchema,
  statisticsInsightsResponseSchema,
  statisticsStartInputSchema,
  statisticsStartResponseSchema,
} from "./statistics-insights.js";

const WEEKDAYS = Array.from({ length: 7 }, (_, index) => ({
  average: index === 6 ? null : 1.5,
  days: index === 6 ? 2 : 12,
}));

const ANSWER = {
  asked: 90,
  days: 90,
  start: "2026-01-01",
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
  it("takes 30, 90 or 365 days, or nothing for the whole period since the start", () => {
    expect(statisticsInsightsQuerySchema.parse({})).toEqual({});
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
  it("knows twenty-two series, each once", () => {
    expect(STATISTICS_SERIES).toHaveLength(22);
    expect(new Set(STATISTICS_SERIES).size).toBe(22);
  });

  it("gives every series an area, so a page can draw its legend early", () => {
    expect(Object.keys(STATISTICS_AREA_OF_SERIES)).toEqual([
      ...STATISTICS_SERIES,
    ]);
    expect(
      new Set([
        ...STATISTICS_AREAS,
        ...Object.values(STATISTICS_AREA_OF_SERIES),
      ]).size,
    ).toBe(STATISTICS_AREAS.length);
  });

  it("accepts the period since the start, of any length", () => {
    const since = { ...ANSWER, asked: null, days: 21, start: "2026-11-25" };

    expect(statisticsInsightsResponseSchema.parse(since)).toEqual(since);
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
    ["another period", { asked: 60 }],
    ["a period without a day", { days: 0 }],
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

describe("the start of the statistics", () => {
  it("takes a date, or null to go back to the first day", () => {
    for (const date of ["2026-11-25", null]) {
      expect(statisticsStartInputSchema.parse({ date })).toEqual({ date });
    }
    expect(statisticsStartInputSchema.safeParse({}).success).toBe(false);
    expect(statisticsStartInputSchema.safeParse({ date: "" }).success).toBe(
      false,
    );
  });

  it("always answers the day it counts from", () => {
    const answer = { chosen: null, firstDay: null, from: "2026-12-15" };

    expect(statisticsStartResponseSchema.parse(answer)).toEqual(answer);
    expect(
      statisticsStartResponseSchema.safeParse({ ...answer, from: null })
        .success,
    ).toBe(false);
  });
});
