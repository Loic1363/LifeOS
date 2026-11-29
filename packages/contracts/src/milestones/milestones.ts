import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

export const ACHIEVEMENT_TIERS = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "diamond",
] as const;

export const ACHIEVEMENT_TIER_XP = {
  bronze: 50,
  silver: 100,
  gold: 200,
  platinum: 400,
  diamond: 800,
} as const;

export const ACHIEVEMENT_TIER_COINS = {
  bronze: 10,
  silver: 25,
  gold: 50,
  platinum: 100,
  diamond: 250,
} as const;

export const COIN_SOURCE_KINDS = [
  "achievement-tier",
  "mission",
  "mission-bonus",
  "plan-occurrence",
  "plan-period",
] as const;

export const MISSION_PERIODS = ["day", "week"] as const;
export const MISSIONS_PER_PERIOD = 3;
export const GAINS_SHOWN_AT_ONCE_MAX = 500;

export const ACHIEVEMENT_CATEGORIES = [
  "running",
  "sleep",
  "weight",
  "gym",
  "learning",
  "social",
  "drinks",
  "logging",
  "plans",
] as const;

export const ACHIEVEMENT_FAMILIES = [
  "running-distance",
  "longest-run",
  "runs",
  "running-best-period",
  "running-climb",
  "nights",
  "nights-in-a-row",
  "best-sleep-score",
  "deep-sleep",
  "kilograms-lost",
  "weigh-ins",
  "weigh-ins-in-a-row",
  "gym-sessions",
  "load-lifted",
  "repetitions",
  "best-set",
  "episodes",
  "pages-read",
  "words-learned",
  "books-finished",
  "words-from-one-source",
  "seasons-watched",
  "learning-days-in-a-row",
  "outings",
  "people-seen",
  "outings-in-a-period",
  "outings-with-one-person",
  "alcohol-free-days",
  "alcohol-free-days-in-a-row",
  "alcohol-free-periods",
  "water-days",
  "days-logged",
  "days-logged-in-a-row",
  "best-evolution-score",
  "weeks-at-target",
  "weeks-at-target-in-a-row",
  "plan-occurrences-done",
  "plan-occurrences-in-a-row",
  "plan-goals-reached",
] as const;

export const CHARACTER_TRAITS = [
  "sleep",
  "weight",
  "activity",
  "social",
  "gym",
  "learning",
] as const;

export const CHARACTER_TRAIT_BEST_STATE = {
  sleep: 2,
  weight: 2,
  activity: 2,
  social: 2,
  gym: 2,
  learning: 1,
} as const;

export const CHARACTER_STAGE_COUNT = 7;
export const CHARACTER_STAGE_FIRST_LEVELS = [1, 4, 8, 12, 16, 20, 25] as const;
export const LEVEL_COST_STEP_XP = 250;
export const DAILY_XP_MAXIMUM = 100;
export const CHARACTER_LEVEL_UPS_SHOWN = 5;
export const CHARACTER_BADGES_SHOWN = 6;

const TRAIT_STATE_MAX = 2;
const ACHIEVEMENT_ID_MAX_LENGTH = 80;
const MISSION_ID_MAX_LENGTH = 80;

export const achievementTierSchema = z.enum(ACHIEVEMENT_TIERS);
export const achievementCategorySchema = z.enum(ACHIEVEMENT_CATEGORIES);
export const achievementFamilySchema = z.enum(ACHIEVEMENT_FAMILIES);
export const characterTraitSchema = z.enum(CHARACTER_TRAITS);
export const coinSourceKindSchema = z.enum(COIN_SOURCE_KINDS);
export const missionPeriodSchema = z.enum(MISSION_PERIODS);

const stageNumberSchema = z.int().min(1).max(CHARACTER_STAGE_COUNT);
const xpSchema = z.int().min(0);
const achievementIdSchema = z.string().min(1).max(ACHIEVEMENT_ID_MAX_LENGTH);

export const characterStageSchema = z.strictObject({
  stage: stageNumberSchema,
  name: z.string().min(1),
});

export const characterNextStageSchema = z.strictObject({
  stage: stageNumberSchema,
  name: z.string().min(1),
  level: z.int().min(1),
  xpAway: xpSchema,
});

export const pendingDayXpSchema = z.strictObject({
  date: calendarDateSchema,
  xp: z.int().min(0).max(DAILY_XP_MAXIMUM),
});

export const characterTraitStateSchema = z.strictObject({
  trait: characterTraitSchema,
  state: z.int().min(0).max(TRAIT_STATE_MAX),
  words: z.string().min(1),
  figure: z.string().min(1).nullable(),
  next: z.string().min(1).nullable(),
  notice: z.string().min(1).nullable(),
});

export const characterLevelUpSchema = z.strictObject({
  level: z.int().min(2),
  newStage: stageNumberSchema.nullable(),
  date: calendarDateSchema,
});

export const unlockedBadgeSchema = z.strictObject({
  achievementId: achievementIdSchema,
  title: z.string().min(1),
  category: achievementCategorySchema,
  family: achievementFamilySchema,
  tier: achievementTierSchema,
  date: calendarDateSchema,
});

export const categoryBadgesSchema = z.strictObject({
  category: achievementCategorySchema,
  family: achievementFamilySchema.nullable(),
  highestTier: achievementTierSchema.nullable(),
  unlocked: z.int().min(0),
  total: z.int().min(0),
});

export const coinBalanceSchema = z.strictObject({
  balance: z.int(),
});

export const missionSchema = z.strictObject({
  id: z.string().min(1).max(MISSION_ID_MAX_LENGTH),
  category: achievementCategorySchema,
  name: z.string().min(1),
  amount: z.number().positive(),
  value: z.number().min(0),
  coins: z.int().positive(),
  completed: z.boolean(),
  progress: z.string().min(1),
});

export const missionBonusSchema = z.strictObject({
  coins: z.int().min(0),
  earned: z.boolean(),
});

export const periodMissionsSchema = z.strictObject({
  period: missionPeriodSchema,
  periodStart: calendarDateSchema,
  missions: z.array(missionSchema).max(MISSIONS_PER_PERIOD),
  bonus: missionBonusSchema,
});

export const characterMissionsSchema = z.strictObject({
  day: periodMissionsSchema,
  week: periodMissionsSchema,
});

export const characterResponseSchema = z.strictObject({
  date: calendarDateSchema,
  stage: characterStageSchema,
  level: z.int().min(1),
  totalXp: xpSchema,
  xpIntoLevel: xpSchema,
  levelCostXp: z.int().min(LEVEL_COST_STEP_XP),
  xpToNextLevel: z.int().min(1),
  pendingXp: z.array(pendingDayXpSchema),
  nextStage: characterNextStageSchema.nullable(),
  traits: z.array(characterTraitStateSchema).length(CHARACTER_TRAITS.length),
  levelUps: z.array(characterLevelUpSchema).max(CHARACTER_LEVEL_UPS_SHOWN),
  latestBadges: z.array(unlockedBadgeSchema).max(CHARACTER_BADGES_SHOWN),
  badges: z.strictObject({
    unlocked: z.int().min(0),
    total: z.int().min(0),
  }),
  categories: z
    .array(categoryBadgesSchema)
    .length(ACHIEVEMENT_CATEGORIES.length),
  coins: coinBalanceSchema,
  missions: characterMissionsSchema,
});

export const achievementTierStateSchema = z.strictObject({
  tier: achievementTierSchema,
  title: z.string().min(1),
  threshold: z.number().positive(),
  xp: z.int().positive(),
  coins: z.int().positive(),
  unlockedOn: calendarDateSchema.nullable(),
});

export const achievementProgressSchema = z.strictObject({
  value: z.number().min(0),
  target: z.number().positive().nullable(),
  text: z.string().min(1),
});

export const achievementSchema = z.strictObject({
  id: achievementIdSchema,
  family: achievementFamilySchema,
  category: achievementCategorySchema,
  name: z.string().min(1),
  description: z.string().min(1),
  tiers: z
    .array(achievementTierStateSchema)
    .min(1)
    .max(ACHIEVEMENT_TIERS.length),
  progress: achievementProgressSchema,
});

export const achievementsResponseSchema = z.strictObject({
  achievements: z.array(achievementSchema),
  badges: z.strictObject({
    unlocked: z.int().min(0),
    total: z.int().min(0),
  }),
  coins: z.strictObject({
    fromAchievements: z.int().min(0),
  }),
});

export const coinEntrySchema = z.strictObject({
  id: z.int().positive(),
  date: calendarDateSchema,
  amount: z.int(),
  kind: coinSourceKindSchema,
  label: z.string().min(1),
});

export const coinsResponseSchema = z.strictObject({
  balance: z.int(),
  entries: z.array(coinEntrySchema),
});

export const gainBadgeSchema = z.strictObject({
  category: achievementCategorySchema,
  family: achievementFamilySchema,
  tier: achievementTierSchema,
});

export const gainSchema = z.strictObject({
  id: z.int().positive(),
  kind: coinSourceKindSchema,
  date: calendarDateSchema,
  coins: z.int().positive(),
  label: z.string().min(1),
  badge: gainBadgeSchema.nullable(),
  category: achievementCategorySchema.nullable(),
  period: missionPeriodSchema.nullable(),
});

export const historyGainsSchema = z.strictObject({
  badges: z.int().min(0),
  coins: z.int().min(0),
});

export const gainsResponseSchema = z.strictObject({
  balance: z.int(),
  history: historyGainsSchema.nullable(),
  gains: z.array(gainSchema),
});

export const gainsShownRequestSchema = z.strictObject({
  ids: z.array(z.int().positive()).max(GAINS_SHOWN_AT_ONCE_MAX),
  history: z.boolean(),
});

export const ARTWORK_FILE_EXTENSIONS = ["png", "svg"] as const;
export const ARTWORK_FOLDERS = [
  "scenes",
  "character",
  "badges/frames",
  "badges/pictograms",
  "chest",
] as const;

export const artworkFileSchema = z.strictObject({
  path: z.string().min(1),
  url: z.string().min(1),
});

export const artworkManifestResponseSchema = z.strictObject({
  files: z.array(artworkFileSchema),
});

export type AchievementTier = z.infer<typeof achievementTierSchema>;
export type AchievementCategory = z.infer<typeof achievementCategorySchema>;
export type AchievementFamily = z.infer<typeof achievementFamilySchema>;
export type CharacterTrait = z.infer<typeof characterTraitSchema>;
export type CharacterStage = z.infer<typeof characterStageSchema>;
export type CharacterNextStage = z.infer<typeof characterNextStageSchema>;
export type PendingDayXp = z.infer<typeof pendingDayXpSchema>;
export type CharacterTraitState = z.infer<typeof characterTraitStateSchema>;
export type CharacterLevelUp = z.infer<typeof characterLevelUpSchema>;
export type UnlockedBadge = z.infer<typeof unlockedBadgeSchema>;
export type CategoryBadges = z.infer<typeof categoryBadgesSchema>;
export type CharacterResponse = z.infer<typeof characterResponseSchema>;
export type AchievementTierState = z.infer<typeof achievementTierStateSchema>;
export type AchievementProgress = z.infer<typeof achievementProgressSchema>;
export type Achievement = z.infer<typeof achievementSchema>;
export type AchievementsResponse = z.infer<typeof achievementsResponseSchema>;
export type CoinSourceKind = z.infer<typeof coinSourceKindSchema>;
export type MissionPeriod = z.infer<typeof missionPeriodSchema>;
export type CoinBalance = z.infer<typeof coinBalanceSchema>;
export type Mission = z.infer<typeof missionSchema>;
export type MissionBonus = z.infer<typeof missionBonusSchema>;
export type PeriodMissions = z.infer<typeof periodMissionsSchema>;
export type CharacterMissions = z.infer<typeof characterMissionsSchema>;
export type CoinEntry = z.infer<typeof coinEntrySchema>;
export type CoinsResponse = z.infer<typeof coinsResponseSchema>;
export type GainBadge = z.infer<typeof gainBadgeSchema>;
export type Gain = z.infer<typeof gainSchema>;
export type HistoryGains = z.infer<typeof historyGainsSchema>;
export type GainsResponse = z.infer<typeof gainsResponseSchema>;
export type GainsShownRequest = z.infer<typeof gainsShownRequestSchema>;
export type ArtworkFile = z.infer<typeof artworkFileSchema>;
export type ArtworkManifestResponse = z.infer<
  typeof artworkManifestResponseSchema
>;
