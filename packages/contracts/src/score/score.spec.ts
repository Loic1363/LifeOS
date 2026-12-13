import { describe, expect, it } from "vitest";
import {
  SCORE_ALCOHOL_FEWER_WEEKS_POINTS,
  SCORE_ALCOHOL_FREE_DAYS_POINTS,
  SCORE_ALCOHOL_LIMIT_WEEKS_POINTS,
  SCORE_CRITERIA,
  SCORE_CRITERION_MAXIMUM,
  SCORE_HIGHEST_LEVEL,
  SCORE_LEVEL_POINTS,
  SCORE_MAXIMUM,
  SCORE_PILLARS,
  SCORE_PILLAR_CRITERIA,
  SCORE_PILLAR_MAXIMUM,
  SCORE_PILLAR_STATES,
  SCORE_WEIGHT_HEADLINE_POINTS,
  SCORE_WINDOW_DAYS,
  scoreHistoryQuerySchema,
  scoreHistoryResponseSchema,
  scoreQuerySchema,
  scoreResponseSchema,
} from "./score.js";

const HEALTH = {
  change: 18,
  key: "health",
  points: 236,
  maximum: 400,
  state: "tracked",
  criteria: [
    {
      key: "sleep",
      points: 63,
      maximum: 80,
      inputs: { nights: 30, averageScore: 78.266667 },
    },
    {
      key: "alcohol",
      points: 54,
      maximum: 80,
      inputs: {
        weeks: 5,
        daysElapsed: 33,
        alcoholFreeDays: 18,
        alcoholFreeDaysPerWeek: 3.818182,
        alcoholFreeDaysTarget: 5,
        weeklyDrinkLimit: 7,
        weeksWithinLimit: 4,
        comparedWeeks: 5,
        weeksNotAbovePrevious: 3,
      },
    },
    {
      key: "running",
      points: 32,
      maximum: 80,
      inputs: {
        distanceKm: 34.3,
        runs: 6,
        weeklyGoalKm: 20,
        targetKm: 85.714286,
      },
    },
    {
      key: "weight",
      points: 40,
      maximum: 80,
      inputs: {
        headline: "slowing_down",
        weightKg: 101,
        weightDate: "2026-11-13",
      },
    },
    {
      key: "gym",
      points: 47,
      maximum: 80,
      inputs: {
        count: 8,
        weeklyTarget: 3,
        cappedCount: 7.571429,
        windowTarget: 12.857143,
      },
    },
  ],
};

const LEARNING = {
  change: -6,
  key: "learning",
  points: 172,
  maximum: 300,
  state: "tracked",
  criteria: [
    {
      key: "englishEpisodes",
      points: 84,
      maximum: 120,
      inputs: {
        count: 17,
        weeklyTarget: 5,
        cappedCount: 15,
        windowTarget: 21.428571,
      },
    },
    {
      key: "reading",
      points: 60,
      maximum: 120,
      inputs: {
        count: 214,
        weeklyTarget: 100,
        cappedCount: 214,
        windowTarget: 428.571429,
      },
    },
    {
      key: "vocabulary",
      points: 28,
      maximum: 60,
      inputs: {
        count: 60,
        weeklyTarget: 30,
        cappedCount: 60,
        windowTarget: 128.571429,
      },
    },
  ],
};

const UNTRACKED = {
  change: 0,
  key: "learning",
  points: 0,
  maximum: 300,
  state: "not_tracked",
  criteria: [],
};

const SOCIAL = {
  change: 0,
  key: "social",
  points: 200,
  maximum: 300,
  state: "tracked",
  criteria: [
    {
      key: "outings",
      points: 200,
      maximum: 300,
      inputs: {
        count: 7,
        weeklyTarget: 2,
        cappedCount: 5.714286,
        windowTarget: 8.571429,
      },
    },
  ],
};

const SCORE = {
  date: "2026-11-13",
  windowFrom: "2026-10-15",
  total: 608,
  maximum: 1000,
  change: -12,
  changeSince: "2026-10-14",
  level: { current: 6, earlier: 6, next: { level: 7, points: 92 } },
  pillars: [HEALTH, LEARNING, SOCIAL],
};

describe("scoreQuerySchema", () => {
  it("accepts a calendar date or nothing", () => {
    expect(scoreQuerySchema.parse({})).toEqual({});
    expect(scoreQuerySchema.parse({ date: "2026-11-13" })).toEqual({
      date: "2026-11-13",
    });
  });

  it("refuses another date format and an unknown field", () => {
    expect(scoreQuerySchema.safeParse({ date: "13/11/2026" }).success).toBe(
      false,
    );
    expect(scoreQuerySchema.safeParse({ day: "2026-11-13" }).success).toBe(
      false,
    );
  });
});

describe("scoreHistoryQuerySchema", () => {
  it("requires both bounds as calendar dates", () => {
    expect(
      scoreHistoryQuerySchema.parse({ from: "2026-05-18", to: "2026-11-13" }),
    ).toEqual({ from: "2026-05-18", to: "2026-11-13" });
    expect(
      scoreHistoryQuerySchema.safeParse({ from: "2026-05-18" }).success,
    ).toBe(false);
    expect(
      scoreHistoryQuerySchema.safeParse({ from: "2026-W21", to: "2026-W46" })
        .success,
    ).toBe(false);
  });
});

describe("scoreResponseSchema", () => {
  it("accepts a score with its pillars, criteria and inputs", () => {
    expect(scoreResponseSchema.parse(SCORE)).toEqual(SCORE);
  });

  it("accepts criteria without data", () => {
    const empty = {
      ...SCORE,
      total: 0,
      change: 0,
      pillars: [
        {
          ...HEALTH,
          points: 0,
          criteria: [
            {
              key: "sleep",
              points: 0,
              maximum: 80,
              inputs: { nights: 0, averageScore: null },
            },
            {
              key: "alcohol",
              points: 0,
              maximum: 80,
              inputs: {
                weeks: 0,
                daysElapsed: 0,
                alcoholFreeDays: 0,
                alcoholFreeDaysPerWeek: null,
                alcoholFreeDaysTarget: 5,
                weeklyDrinkLimit: 7,
                weeksWithinLimit: 0,
                comparedWeeks: 0,
                weeksNotAbovePrevious: 0,
              },
            },
            {
              key: "running",
              points: 0,
              maximum: 80,
              inputs: {
                distanceKm: 0,
                runs: 0,
                weeklyGoalKm: null,
                targetKm: 40,
              },
            },
            {
              key: "weight",
              points: 0,
              maximum: 80,
              inputs: { headline: null, weightKg: null, weightDate: null },
            },
          ],
        },
        UNTRACKED,
        { ...SOCIAL, points: 0, criteria: [] },
      ],
    };

    expect(scoreResponseSchema.parse(empty)).toEqual(empty);
  });

  it("refuses a weekly-capped criterion without its weekly target or with a target of zero", () => {
    const withSocial = (inputs: unknown) => ({
      ...SCORE,
      pillars: [
        HEALTH,
        LEARNING,
        {
          ...SOCIAL,
          criteria: [{ key: "outings", points: 200, maximum: 300, inputs }],
        },
      ],
    });

    expect(
      scoreResponseSchema.safeParse(
        withSocial({ count: 7, cappedCount: 5, windowTarget: 8.57 }),
      ).success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse(
        withSocial({
          count: 0,
          weeklyTarget: 0,
          cappedCount: 0,
          windowTarget: 8.57,
        }),
      ).success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse(
        withSocial({ eveningsOut: 4, targetEvenings: 6 }),
      ).success,
    ).toBe(false);
  });

  it("refuses points that are not whole or are negative", () => {
    expect(
      scoreResponseSchema.safeParse({ ...SCORE, total: 608.5 }).success,
    ).toBe(false);
    expect(scoreResponseSchema.safeParse({ ...SCORE, total: -1 }).success).toBe(
      false,
    );
    expect(
      scoreResponseSchema.safeParse({ ...SCORE, change: 1.5 }).success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse({
        ...SCORE,
        pillars: [{ ...HEALTH, change: 2.5 }, LEARNING, SOCIAL],
      }).success,
    ).toBe(false);
  });

  it("gives the level now and 30 days earlier, from 0 to 10, and the points to the next one", () => {
    const top = {
      ...SCORE,
      total: 1000,
      level: { current: 10, earlier: 9, next: null },
    };
    expect(scoreResponseSchema.parse(top).level).toEqual(top.level);
    const refused = [
      { current: 11, earlier: 6, next: null },
      { current: -1, earlier: 6, next: { level: 0, points: 100 } },
      { current: 6, earlier: 6.5, next: { level: 7, points: 92 } },
      { current: 6, earlier: 6, next: { level: 7, points: 0 } },
      { current: 6, earlier: 6, next: { level: 7, points: 101 } },
      { current: 6, earlier: 6, next: { level: 11, points: 92 } },
      { current: 6, earlier: 6 },
    ];
    for (const level of refused) {
      expect(scoreResponseSchema.safeParse({ ...SCORE, level }).success).toBe(
        false,
      );
    }
    const withoutLevel = Object.fromEntries(
      Object.entries(SCORE).filter(([key]) => key !== "level"),
    );
    expect(scoreResponseSchema.safeParse(withoutLevel).success).toBe(false);
  });

  it("gives each pillar its change, which may be negative, and requires it", () => {
    const withoutChange = Object.fromEntries(
      Object.entries(HEALTH).filter(([key]) => key !== "change"),
    );

    expect(
      scoreResponseSchema.parse(SCORE).pillars.map((pillar) => pillar.change),
    ).toEqual([18, -6, 0]);
    expect(
      scoreResponseSchema.safeParse({
        ...SCORE,
        pillars: [withoutChange, LEARNING, SOCIAL],
      }).success,
    ).toBe(false);
  });

  it("refuses a pillar, a state, a criterion or an input it does not know", () => {
    const withPillar = (pillar: unknown) => ({
      ...SCORE,
      pillars: [pillar, LEARNING, SOCIAL],
    });

    expect(
      scoreResponseSchema.safeParse(withPillar({ ...HEALTH, key: "money" }))
        .success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse(withPillar({ ...HEALTH, state: "paused" }))
        .success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse(
        withPillar({
          ...HEALTH,
          criteria: [
            { key: "steps", points: 1, maximum: 80, inputs: { steps: 9000 } },
          ],
        }),
      ).success,
    ).toBe(false);
    expect(
      scoreResponseSchema.safeParse(
        withPillar({
          ...HEALTH,
          criteria: [
            {
              key: "sleep",
              points: 78,
              maximum: 80,
              inputs: { nights: 30, averageScore: 78, bestScore: 91 },
            },
          ],
        }),
      ).success,
    ).toBe(false);
  });
});

describe("scoreHistoryResponseSchema", () => {
  it("accepts one whole total per ISO week with the points of each pillar", () => {
    const history = {
      weeks: [
        {
          week: "2026-W45",
          date: "2026-11-08",
          total: 421,
          pillars: [
            { key: "health", points: 201 },
            { key: "learning", points: 100 },
            { key: "social", points: 120 },
          ],
        },
        {
          week: "2026-W46",
          date: "2026-11-13",
          total: 436,
          pillars: [
            { key: "health", points: 216 },
            { key: "learning", points: 100 },
            { key: "social", points: 120 },
          ],
        },
      ],
    };

    expect(scoreHistoryResponseSchema.parse(history)).toEqual(history);
    expect(scoreHistoryResponseSchema.parse({ weeks: [] })).toEqual({
      weeks: [],
    });
  });

  it("refuses a week without its date or its pillars, a total that is not whole and an unknown pillar", () => {
    const pillars = [{ key: "health", points: 436 }];
    expect(
      scoreHistoryResponseSchema.safeParse({
        weeks: [{ week: "2026-W46", total: 436, pillars }],
      }).success,
    ).toBe(false);
    expect(
      scoreHistoryResponseSchema.safeParse({
        weeks: [{ week: "2026-W46", date: "2026-11-13", total: 436 }],
      }).success,
    ).toBe(false);
    expect(
      scoreHistoryResponseSchema.safeParse({
        weeks: [
          { week: "2026-W46", date: "2026-11-13", total: 436.2, pillars },
        ],
      }).success,
    ).toBe(false);
    expect(
      scoreHistoryResponseSchema.safeParse({
        weeks: [
          {
            week: "2026-W46",
            date: "2026-11-13",
            total: 436,
            pillars: [{ key: "money", points: 436 }],
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("the constants of the score", () => {
  it("count one level per 100 points, up to level 10", () => {
    expect(SCORE_LEVEL_POINTS).toBe(100);
    expect(SCORE_HIGHEST_LEVEL).toBe(10);
  });

  it("add the pillars up to 1000 and the criteria up to their pillar", () => {
    expect(SCORE_WINDOW_DAYS).toBe(30);
    expect(
      SCORE_PILLARS.reduce(
        (total, pillar) => total + SCORE_PILLAR_MAXIMUM[pillar],
        0,
      ),
    ).toBe(SCORE_MAXIMUM);
    expect(
      SCORE_PILLAR_CRITERIA.health.reduce(
        (total, criterion) => total + SCORE_CRITERION_MAXIMUM[criterion],
        0,
      ),
    ).toBe(SCORE_PILLAR_MAXIMUM.health);
    expect(
      SCORE_PILLAR_CRITERIA.learning.reduce(
        (total, criterion) => total + SCORE_CRITERION_MAXIMUM[criterion],
        0,
      ),
    ).toBe(SCORE_PILLAR_MAXIMUM.learning);
    expect(SCORE_CRITERION_MAXIMUM.outings).toBe(SCORE_PILLAR_MAXIMUM.social);
  });

  it("give Health six criteria: sleep and alcohol of 70 points, the four others of 65", () => {
    expect(SCORE_PILLAR_CRITERIA.health).toEqual([
      "sleep",
      "alcohol",
      "running",
      "weight",
      "gym",
      "homeUpkeep",
    ]);
    expect(
      SCORE_PILLAR_CRITERIA.health.map(
        (criterion) => SCORE_CRITERION_MAXIMUM[criterion],
      ),
    ).toEqual([70, 70, 65, 65, 65, 65]);
  });

  it("scale the alcohol parts to 70 points and the weight plan points to 65", () => {
    expect(SCORE_ALCOHOL_FREE_DAYS_POINTS).toBe(35);
    expect(SCORE_ALCOHOL_LIMIT_WEEKS_POINTS).toBe(21);
    expect(SCORE_ALCOHOL_FEWER_WEEKS_POINTS).toBe(14);
    expect(
      SCORE_ALCOHOL_FREE_DAYS_POINTS +
        SCORE_ALCOHOL_LIMIT_WEEKS_POINTS +
        SCORE_ALCOHOL_FEWER_WEEKS_POINTS,
    ).toBe(SCORE_CRITERION_MAXIMUM.alcohol);
    expect(SCORE_WEIGHT_HEADLINE_POINTS).toEqual({
      on_track: 65,
      faster_than_planned: 52,
      catching_up: 45.5,
      slowing_down: 32.5,
      behind_plan: 19.5,
      not_enough_data: 0,
    });
  });

  it("know the pillars, their states and the criteria", () => {
    expect(SCORE_PILLARS).toEqual(["health", "learning", "social"]);
    expect(SCORE_PILLAR_STATES).toEqual(["tracked", "not_tracked"]);
    expect(SCORE_CRITERIA).toEqual([
      "sleep",
      "alcohol",
      "running",
      "weight",
      "gym",
      "homeUpkeep",
      "englishEpisodes",
      "reading",
      "vocabulary",
      "outings",
    ]);
  });
});
