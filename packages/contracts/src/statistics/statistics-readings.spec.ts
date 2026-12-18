import { describe, expect, it } from "vitest";
import {
  STATISTICS_AREA_OF_HABIT,
  STATISTICS_HABITS,
  statisticsAftermathQuerySchema,
  statisticsAftermathResponseSchema,
  statisticsBestDaysQuerySchema,
  statisticsBestDaysResponseSchema,
  statisticsDriversQuerySchema,
  statisticsDriversResponseSchema,
  statisticsProgressResponseSchema,
} from "./statistics-readings.js";

const COUNTED = {
  start: "2026-08-19",
  to: "2026-12-16",
  days: 120,
  state: "enough",
};

const LOWER = {
  value: -9,
  low: -12,
  high: -6,
  clear: true,
  text: "−9 points",
  intervalText: "−12 to −6 points",
};

const DRIVERS = {
  ...COUNTED,
  measure: "sleepScore",
  sentence: "Nothing is clear yet.",
  habits: [
    {
      habit: "severalAlcoholicDrinks",
      area: "drinks",
      after: { average: 62, days: 12 },
      without: { average: 71, days: 90 },
      difference: LOWER,
    },
    {
      habit: "run",
      area: "activity",
      after: { average: null, days: 3 },
      without: { average: null, days: 90 },
      difference: null,
    },
  ],
  skipped: ["shortNight"],
};

const BEST_DAYS = {
  ...COUNTED,
  measure: "mood",
  sentence: "Nothing is clear yet.",
  daysNeeded: 0,
  best: { limit: 4, days: 30 },
  worst: { limit: 3, days: 28 },
  series: [
    {
      key: "sleepScore",
      momentText: "the night before",
      measuredTogether: false,
      best: { average: 71, days: 30 },
      worst: { average: 62, days: 28 },
      difference: LOWER,
    },
  ],
};

const AFTERMATH = {
  ...COUNTED,
  trigger: "severalAlcoholicDrinks",
  triggerDays: 12,
  sentence: "Nothing is clear yet.",
  rows: [
    {
      outcome: "sleepScore",
      measuredTogether: false,
      baseline: { average: 71, days: 50 },
      cells: Array.from({ length: 4 }, () => ({
        momentText: "the next day",
        after: { average: 62, days: 12 },
        difference: LOWER,
        strength: 0.8,
      })),
    },
  ],
};

const PROGRESS = {
  ...COUNTED,
  daysRemaining: 0,
  sentence: "Nothing is clearly better yet.",
  areas: [
    {
      area: "sleep",
      series: [
        {
          key: "sleepScore",
          first: { average: 71, days: 14 },
          last: { average: 62, days: 14 },
          difference: LOWER,
          verdict: "worse",
        },
      ],
    },
  ],
};

describe("the habits", () => {
  it("are ten, each once, each with an area", () => {
    expect(new Set(STATISTICS_HABITS).size).toBe(10);
    expect(Object.keys(STATISTICS_AREA_OF_HABIT)).toEqual([
      ...STATISTICS_HABITS,
    ]);
  });
});

describe("the questions of the reading tabs", () => {
  it("have the defaults of each tab", () => {
    expect(statisticsDriversQuerySchema.parse({})).toEqual({
      measure: "sleepScore",
    });
    expect(statisticsBestDaysQuerySchema.parse({})).toEqual({
      measure: "mood",
    });
    expect(statisticsAftermathQuerySchema.parse({})).toEqual({
      trigger: "severalAlcoholicDrinks",
      outcomes: ["sleepScore", "restingHeartRate", "energy", "mood"],
    });
  });

  it("take one to four outcomes", () => {
    expect(
      statisticsAftermathQuerySchema.parse({
        trigger: "run",
        outcomes: "mood",
      }),
    ).toEqual({ trigger: "run", outcomes: ["mood"] });
  });

  it.each([
    ["no outcome", { outcomes: "" }],
    ["five outcomes", { outcomes: "mood,energy,steps,water,coffee" }],
    ["an outcome named twice", { outcomes: "mood,mood" }],
    ["an unknown outcome", { outcomes: "mood,height" }],
    ["an unknown trigger", { trigger: "cinema" }],
    ["an unknown parameter", { days: "30" }],
  ])("refuse %s", (_, query) => {
    expect(statisticsAftermathQuerySchema.safeParse(query).success).toBe(false);
  });

  it("refuse an unknown measure", () => {
    expect(
      statisticsDriversQuerySchema.safeParse({ measure: "height" }).success,
    ).toBe(false);
    expect(
      statisticsBestDaysQuerySchema.safeParse({ measure: "steps" }).success,
    ).toBe(false);
  });
});

describe("the answers of the reading tabs", () => {
  it("accept a full answer", () => {
    expect(statisticsDriversResponseSchema.parse(DRIVERS)).toEqual(DRIVERS);
    expect(statisticsBestDaysResponseSchema.parse(BEST_DAYS)).toEqual(
      BEST_DAYS,
    );
    expect(statisticsAftermathResponseSchema.parse(AFTERMATH)).toEqual(
      AFTERMATH,
    );
    expect(statisticsProgressResponseSchema.parse(PROGRESS)).toEqual(PROGRESS);
  });

  it("refuse an empty sentence, a best group under five days and an extra field", () => {
    expect(
      statisticsAftermathResponseSchema.safeParse({
        ...AFTERMATH,
        sentence: "",
      }).success,
    ).toBe(false);
    expect(
      statisticsDriversResponseSchema.safeParse({ ...DRIVERS, sentence: "" })
        .success,
    ).toBe(false);
    expect(
      statisticsBestDaysResponseSchema.safeParse({
        ...BEST_DAYS,
        best: { limit: 5, days: 4 },
      }).success,
    ).toBe(false);
    expect(
      statisticsProgressResponseSchema.safeParse({
        ...PROGRESS,
        advice: "Sleep more",
      }).success,
    ).toBe(false);
  });
});
