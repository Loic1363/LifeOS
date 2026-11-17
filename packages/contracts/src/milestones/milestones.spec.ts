import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_FAMILIES,
  ACHIEVEMENT_TIERS,
  ACHIEVEMENT_TIER_XP,
  CHARACTER_STAGE_COUNT,
  CHARACTER_STAGE_FIRST_LEVELS,
  CHARACTER_TRAITS,
  achievementsResponseSchema,
  artworkManifestResponseSchema,
  characterResponseSchema,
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
};

describe("milestone constants", () => {
  it("names five tiers with their experience and seven stages", () => {
    expect(ACHIEVEMENT_TIERS.map((tier) => ACHIEVEMENT_TIER_XP[tier])).toEqual([
      50, 100, 200, 400, 800,
    ]);
    expect(CHARACTER_STAGE_FIRST_LEVELS).toHaveLength(CHARACTER_STAGE_COUNT);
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
      { tier: "bronze", threshold: 25, xp: 50, unlockedOn: "2026-05-02" },
      { tier: "silver", threshold: 100, xp: 100, unlockedOn: null },
    ],
    progress: { value: 38, target: 100, text: "38 of 100 km" },
  };

  it("accepts achievements with their tiers and progress", () => {
    const answer = {
      achievements: [achievement],
      badges: { unlocked: 1, total: 2 },
    };

    expect(achievementsResponseSchema.parse(answer)).toEqual(answer);
  });

  it("refuses an unknown family and an achievement without tier", () => {
    expect(
      achievementsResponseSchema.safeParse({
        achievements: [{ ...achievement, family: "steps" }],
        badges: { unlocked: 0, total: 2 },
      }).success,
    ).toBe(false);
    expect(
      achievementsResponseSchema.safeParse({
        achievements: [{ ...achievement, tiers: [] }],
        badges: { unlocked: 0, total: 0 },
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
