import { z } from "zod";
import { calendarDateSchema, isoWeekSchema } from "../common/calendar.js";
import { planHeadlineCodeSchema } from "../weight/weight.js";

export const SCORE_WINDOW_DAYS = 30;
export const SCORE_CHANGE_DAYS = 30;
export const SCORE_HISTORY_MAX_WEEKS = 104;
export const SCORE_MAXIMUM = 1000;
export const SCORE_LEVEL_POINTS = 100;
export const SCORE_HIGHEST_LEVEL = SCORE_MAXIMUM / SCORE_LEVEL_POINTS;

export const SCORE_PILLARS = ["health", "learning", "social"] as const;

export const SCORE_PILLAR_STATES = ["tracked", "not_tracked"] as const;

export const SCORE_CRITERIA = [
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
] as const;

export const SCORE_PILLAR_MAXIMUM = {
  health: 400,
  learning: 300,
  social: 300,
} as const;

export const SCORE_PILLAR_CRITERIA = {
  health: ["sleep", "alcohol", "running", "weight", "gym", "homeUpkeep"],
  learning: ["englishEpisodes", "reading", "vocabulary"],
  social: ["outings"],
} as const;

export const SCORE_CRITERION_MAXIMUM = {
  sleep: 70,
  alcohol: 70,
  running: 65,
  weight: 65,
  gym: 65,
  homeUpkeep: 65,
  englishEpisodes: 120,
  reading: 120,
  vocabulary: 60,
  outings: 300,
} as const;

export const SCORE_SLEEP_SCORE_FULL = 100;
export const SCORE_ALCOHOL_FREE_DAYS_POINTS = 35;
export const SCORE_ALCOHOL_LIMIT_WEEKS_POINTS = 21;
export const SCORE_ALCOHOL_FEWER_WEEKS_POINTS = 14;
export const SCORE_RUNNING_KM_WITHOUT_GOAL = 40;

export const SCORE_WEIGHT_HEADLINE_POINTS = {
  on_track: 65,
  faster_than_planned: 52,
  catching_up: 45.5,
  slowing_down: 32.5,
  behind_plan: 19.5,
  not_enough_data: 0,
} as const;

export const scoreQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const scoreHistoryQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const scorePillarKeySchema = z.enum(SCORE_PILLARS);
export const scorePillarStateSchema = z.enum(SCORE_PILLAR_STATES);
export const scoreCriterionKeySchema = z.enum(SCORE_CRITERIA);

const pointsSchema = z.int().min(0);
const maximumSchema = z.int().positive();
const countSchema = z.int().min(0);

export const sleepCriterionSchema = z.strictObject({
  key: z.literal("sleep"),
  points: pointsSchema,
  maximum: maximumSchema,
  inputs: z.strictObject({
    nights: countSchema,
    averageScore: z.number().min(0).nullable(),
  }),
});

export const alcoholCriterionSchema = z.strictObject({
  key: z.literal("alcohol"),
  points: pointsSchema,
  maximum: maximumSchema,
  inputs: z.strictObject({
    weeks: countSchema,
    daysElapsed: countSchema,
    alcoholFreeDays: countSchema,
    alcoholFreeDaysPerWeek: z.number().min(0).nullable(),
    alcoholFreeDaysTarget: countSchema,
    weeklyDrinkLimit: countSchema,
    weeksWithinLimit: countSchema,
    comparedWeeks: countSchema,
    weeksNotAbovePrevious: countSchema,
  }),
});

export const runningCriterionSchema = z.strictObject({
  key: z.literal("running"),
  points: pointsSchema,
  maximum: maximumSchema,
  inputs: z.strictObject({
    distanceKm: z.number().min(0),
    runs: countSchema,
    weeklyGoalKm: z.number().min(0).nullable(),
    targetKm: z.number().min(0),
  }),
});

export const weightCriterionSchema = z.strictObject({
  key: z.literal("weight"),
  points: pointsSchema,
  maximum: maximumSchema,
  inputs: z.strictObject({
    headline: planHeadlineCodeSchema.nullable(),
    weightKg: z.number().nullable(),
    weightDate: calendarDateSchema.nullable(),
  }),
});

export const weeklyCappedInputsSchema = z.strictObject({
  count: countSchema,
  weeklyTarget: maximumSchema,
  cappedCount: z.number().min(0),
  windowTarget: z.number().positive(),
});

function weeklyCappedCriterionSchema<Key extends string>(key: Key) {
  return z.strictObject({
    key: z.literal(key),
    points: pointsSchema,
    maximum: maximumSchema,
    inputs: weeklyCappedInputsSchema,
  });
}

export const homeUpkeepCriterionSchema = z.strictObject({
  key: z.literal("homeUpkeep"),
  points: pointsSchema,
  maximum: maximumSchema,
  inputs: z.strictObject({
    done: countSchema,
    declined: countSchema,
    missed: countSchema,
    tracked: z.boolean(),
  }),
});

export const gymCriterionSchema = weeklyCappedCriterionSchema("gym");
export const englishEpisodesCriterionSchema =
  weeklyCappedCriterionSchema("englishEpisodes");
export const readingCriterionSchema = weeklyCappedCriterionSchema("reading");
export const vocabularyCriterionSchema =
  weeklyCappedCriterionSchema("vocabulary");
export const outingsCriterionSchema = weeklyCappedCriterionSchema("outings");

export const scoreCriterionSchema = z.discriminatedUnion("key", [
  sleepCriterionSchema,
  alcoholCriterionSchema,
  runningCriterionSchema,
  weightCriterionSchema,
  gymCriterionSchema,
  homeUpkeepCriterionSchema,
  englishEpisodesCriterionSchema,
  readingCriterionSchema,
  vocabularyCriterionSchema,
  outingsCriterionSchema,
]);

export const scorePillarSchema = z.strictObject({
  key: scorePillarKeySchema,
  points: pointsSchema,
  maximum: maximumSchema,
  state: scorePillarStateSchema,
  change: z.int(),
  criteria: z.array(scoreCriterionSchema),
});

const scoreLevelValueSchema = z.int().min(0).max(SCORE_HIGHEST_LEVEL);

export const scoreNextLevelSchema = z.strictObject({
  level: scoreLevelValueSchema.min(1),
  points: z.int().min(1).max(SCORE_LEVEL_POINTS),
});

export const scoreLevelSchema = z.strictObject({
  current: scoreLevelValueSchema,
  earlier: scoreLevelValueSchema,
  next: scoreNextLevelSchema.nullable(),
});

export const scoreResponseSchema = z.strictObject({
  date: calendarDateSchema,
  windowFrom: calendarDateSchema,
  total: pointsSchema,
  maximum: maximumSchema,
  change: z.int(),
  changeSince: calendarDateSchema,
  level: scoreLevelSchema,
  pillars: z.array(scorePillarSchema),
});

export const scoreWeekPillarSchema = z.strictObject({
  key: scorePillarKeySchema,
  points: pointsSchema,
});

export const scoreWeekSchema = z.strictObject({
  week: isoWeekSchema,
  date: calendarDateSchema,
  total: pointsSchema,
  pillars: z.array(scoreWeekPillarSchema),
});

export const scoreHistoryResponseSchema = z.strictObject({
  weeks: z.array(scoreWeekSchema),
});

export type ScoreQuery = z.infer<typeof scoreQuerySchema>;
export type ScoreHistoryQuery = z.infer<typeof scoreHistoryQuerySchema>;
export type ScorePillarKey = z.infer<typeof scorePillarKeySchema>;
export type ScorePillarState = z.infer<typeof scorePillarStateSchema>;
export type ScoreNextLevel = z.infer<typeof scoreNextLevelSchema>;
export type ScoreLevel = z.infer<typeof scoreLevelSchema>;
export type ScoreCriterionKey = z.infer<typeof scoreCriterionKeySchema>;
export type SleepCriterion = z.infer<typeof sleepCriterionSchema>;
export type AlcoholCriterion = z.infer<typeof alcoholCriterionSchema>;
export type RunningCriterion = z.infer<typeof runningCriterionSchema>;
export type WeightCriterion = z.infer<typeof weightCriterionSchema>;
export type WeeklyCappedInputs = z.infer<typeof weeklyCappedInputsSchema>;
export type GymCriterion = z.infer<typeof gymCriterionSchema>;
export type HomeUpkeepCriterion = z.infer<typeof homeUpkeepCriterionSchema>;
export type EnglishEpisodesCriterion = z.infer<
  typeof englishEpisodesCriterionSchema
>;
export type ReadingCriterion = z.infer<typeof readingCriterionSchema>;
export type VocabularyCriterion = z.infer<typeof vocabularyCriterionSchema>;
export type OutingsCriterion = z.infer<typeof outingsCriterionSchema>;
export type WeeklyCappedCriterion =
  | GymCriterion
  | EnglishEpisodesCriterion
  | ReadingCriterion
  | VocabularyCriterion
  | OutingsCriterion;
export type ScoreCriterion = z.infer<typeof scoreCriterionSchema>;
export type ScorePillar = z.infer<typeof scorePillarSchema>;
export type ScoreResponse = z.infer<typeof scoreResponseSchema>;
export type ScoreWeekPillar = z.infer<typeof scoreWeekPillarSchema>;
export type ScoreWeek = z.infer<typeof scoreWeekSchema>;
export type ScoreHistoryResponse = z.infer<typeof scoreHistoryResponseSchema>;
