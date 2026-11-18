import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_FAMILIES,
  ACHIEVEMENT_TIERS,
  ACHIEVEMENT_TIER_COINS,
  ACHIEVEMENT_TIER_XP,
  CHARACTER_STAGE_COUNT,
  CHARACTER_STAGE_FIRST_LEVELS,
  CHARACTER_TRAITS,
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
  coinsResponseSchema,
  gainsResponseSchema,
  gainsShownRequestSchema,
} from "./milestones.js";

const TRAIT_STATES = CHARACTER_TRAITS.map((trait) => ({
  trait,
  state: 1,
  words: "light shadows",
  figure: "6 h 40 average",
  next: "gone from 7 h",
  notice: null,
}));

const CATEGORIES = ACHIEVEMENT_CATEGORIES.map((category) => ({
  category,
  family: null,
  highestTier: null,
  unlocked: 0,
  total: 12,
}));

const DAY_MISSIONS = {
  period: "day",
  periodStart: "2026-11-17",
  missions: [
    {
      id: "push-ups-30",
      category: "gym",
      name: "30 push-ups",
      amount: 30,
      value: 18,
      coins: 10,
      completed: false,
      progress: "18 of 30 push-ups",
    },
  ],
  bonus: { coins: 25, earned: false },
};

const WEEK_MISSIONS = {
  period: "week",
  periodStart: "2026-11-16",
  missions: [],
  bonus: { coins: 100, earned: false },
};

const CHARACTER = {
  date: "2026-11-17",
  stage: { stage: 4, name: "gathering fruit" },
  level: 12,
  totalXp: 18840,
  xpIntoLevel: 2340,
  levelCostXp: 3000,
  xpToNextLevel: 660,
  pendingXp: [
    { date: "2026-11-16", xp: 79 },
    { date: "2026-11-17", xp: 84 },
  ],
  nextStage: {
    stage: 5,
    name: "first clothes and a tool",
    level: 16,
    xpAway: 11160,
  },
  traits: TRAIT_STATES,
  levelUps: [{ level: 12, newStage: 4, date: "2026-10-22" }],
  latestBadges: [
    {
      achievementId: "first-10k",
      title: "First 10 km",
      category: "running",
      family: "longest-run",
      tier: "silver",
      date: "2026-11-15",
    },
  ],
  badges: { unlocked: 23, total: 104 },
  categories: CATEGORIES,
  coins: { balance: 3960 },
  missions: { day: DAY_MISSIONS, week: WEEK_MISSIONS },
};

describe("milestone constants", () => {
  it("names five tiers with their experience and seven stages", () => {
    expect(ACHIEVEMENT_TIERS.map((tier) => ACHIEVEMENT_TIER_XP[tier])).toEqual([
      50, 100, 200, 400, 800,
    ]);
    expect(CHARACTER_STAGE_FIRST_LEVELS).toHaveLength(CHARACTER_STAGE_COUNT);
  });

  it("gives each tier its coins", () => {
    expect(
      ACHIEVEMENT_TIERS.map((tier) => ACHIEVEMENT_TIER_COINS[tier]),
    ).toEqual([10, 25, 50, 100, 250]);
  });

  it("names each family once", () => {
    expect(new Set(ACHIEVEMENT_FAMILIES).size).toBe(
      ACHIEVEMENT_FAMILIES.length,
    );
  });
});

describe("characterResponseSchema", () => {
  it("accepts the character of the page", () => {
    expect(characterResponseSchema.parse(CHARACTER)).toEqual(CHARACTER);
  });

  it("accepts the last stage, a trait without data and no badge yet", () => {
    const answer = {
      ...CHARACTER,
      nextStage: null,
      pendingXp: [],
      levelUps: [],
      latestBadges: [],
      traits: TRAIT_STATES.map((trait) => ({
        ...trait,
        figure: null,
        next: null,
        notice: "No data",
      })),
    };

    expect(characterResponseSchema.parse(answer)).toEqual(answer);
  });

  it("refuses a fourth mission in a period and a mission without coins", () => {
    const mission = DAY_MISSIONS.missions[0];
    expect(
      characterResponseSchema.safeParse({
        ...CHARACTER,
        missions: {
          day: {
            ...DAY_MISSIONS,
            missions: [mission, mission, mission, mission],
          },
          week: WEEK_MISSIONS,
        },
      }).success,
    ).toBe(false);
    expect(
      characterResponseSchema.safeParse({
        ...CHARACTER,
        missions: {
          day: { ...DAY_MISSIONS, missions: [{ ...mission, coins: 0 }] },
          week: WEEK_MISSIONS,
        },
      }).success,
    ).toBe(false);
  });

  it("refuses a missing trait, a stage above seven and a daily amount above 100", () => {
    expect(
      characterResponseSchema.safeParse({
        ...CHARACTER,
        traits: TRAIT_STATES.slice(1),
      }).success,
    ).toBe(false);
    expect(
      characterResponseSchema.safeParse({
        ...CHARACTER,
        stage: { stage: 8, name: "beyond" },
      }).success,
    ).toBe(false);
    expect(
      characterResponseSchema.safeParse({
        ...CHARACTER,
        pendingXp: [{ date: "2026-11-17", xp: 101 }],
      }).success,
    ).toBe(false);
  });
});

describe("achievementsResponseSchema", () => {
  const achievement = {
    id: "running-distance",
    family: "running-distance",
    category: "running",
    name: "Distance run",
    description: "Kilometres run in total.",
    tiers: [
      {
        tier: "bronze",
        title: "Distance run, 25 km",
        threshold: 25,
        xp: 50,
        coins: 10,
        unlockedOn: "2026-05-02",
      },
      {
        tier: "silver",
        title: "Distance run, 100 km",
        threshold: 100,
        xp: 100,
        coins: 25,
        unlockedOn: null,
      },
    ],
    progress: { value: 38, target: 100, text: "38 of 100 km" },
  };

  it("accepts achievements with their tiers and progress", () => {
    const answer = {
      achievements: [achievement],
      badges: { unlocked: 1, total: 2 },
      coins: { fromAchievements: 10 },
    };

    expect(achievementsResponseSchema.parse(answer)).toEqual(answer);
  });

  it("refuses an unknown family and an achievement without tier", () => {
    expect(
      achievementsResponseSchema.safeParse({
        achievements: [{ ...achievement, family: "steps" }],
        badges: { unlocked: 0, total: 2 },
        coins: { fromAchievements: 0 },
      }).success,
    ).toBe(false);
    expect(
      achievementsResponseSchema.safeParse({
        achievements: [{ ...achievement, tiers: [] }],
        badges: { unlocked: 0, total: 0 },
        coins: { fromAchievements: 0 },
      }).success,
    ).toBe(false);
  });
});

describe("artworkManifestResponseSchema", () => {
  it("accepts the files of the artwork folder", () => {
    const manifest = {
      files: [
        {
          path: "character/stage-4.png",
          url: "/api/artwork/files/character/stage-4.png?v=1",
        },
      ],
    };

    expect(artworkManifestResponseSchema.parse(manifest)).toEqual(manifest);
  });
});

describe("coinsResponseSchema", () => {
  it("accepts the balance with the entries of the ledger", () => {
    const answer = {
      balance: 45,
      entries: [
        {
          id: 2,
          date: "2026-11-17",
          amount: 10,
          kind: "mission",
          label: "30 push-ups",
        },
        {
          id: 1,
          date: "2026-11-15",
          amount: 25,
          kind: "achievement-tier",
          label: "Distance run, 100 km",
        },
      ],
    };

    expect(coinsResponseSchema.parse(answer)).toEqual(answer);
  });

  it("refuses an unknown source kind", () => {
    expect(
      coinsResponseSchema.safeParse({
        balance: 5,
        entries: [
          { id: 1, date: "2026-11-17", amount: 5, kind: "gift", label: "x" },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("gainsResponseSchema", () => {
  const badgeGain = {
    id: 7,
    kind: "achievement-tier",
    date: "2026-11-17",
    coins: 25,
    label: "Distance run, 100 km",
    badge: { category: "running", family: "running-distance", tier: "silver" },
    category: "running",
    period: null,
  };

  it("accepts the gains to reveal and the summary of the history", () => {
    const answer = {
      balance: 3995,
      history: { badges: 139, coins: 3960 },
      gains: [
        badgeGain,
        {
          id: 8,
          kind: "mission-bonus",
          date: "2026-11-17",
          coins: 25,
          label: "All daily missions",
          badge: null,
          category: null,
          period: "day",
        },
      ],
    };

    expect(gainsResponseSchema.parse(answer)).toEqual(answer);
  });

  it("accepts nothing to reveal and refuses a gain without coins", () => {
    const nothing = { balance: 0, history: null, gains: [] };

    expect(gainsResponseSchema.parse(nothing)).toEqual(nothing);
    expect(
      gainsResponseSchema.safeParse({
        ...nothing,
        gains: [{ ...badgeGain, coins: 0 }],
      }).success,
    ).toBe(false);
  });
});

describe("gainsShownRequestSchema", () => {
  it("accepts gains by their number and the history as a whole", () => {
    const request = { ids: [7, 8], history: true };

    expect(gainsShownRequestSchema.parse(request)).toEqual(request);
  });

  it("refuses a number that is not a gain and a missing history flag", () => {
    expect(
      gainsShownRequestSchema.safeParse({ ids: [0], history: false }).success,
    ).toBe(false);
    expect(gainsShownRequestSchema.safeParse({ ids: [7] }).success).toBe(false);
  });
});
