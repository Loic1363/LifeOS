import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { weightKgSchema } from "../day/day.js";

export const BEST_SLEEP_NIGHTS = 30;

const SLEEP_SCORE_MIN = 0;
const SLEEP_SCORE_MAX = 100;

export const longestRunRecordSchema = z.strictObject({
  activityId: z.int().min(1),
  date: calendarDateSchema,
  distanceM: z.number().positive(),
});

export const bestSleepRecordSchema = z.strictObject({
  date: calendarDateSchema,
  score: z.int().min(SLEEP_SCORE_MIN).max(SLEEP_SCORE_MAX),
});

export const longestStreakRecordSchema = z.strictObject({
  days: z.int().min(1),
});

export const lowestWeightRecordSchema = z.strictObject({
  date: calendarDateSchema,
  weightKg: weightKgSchema,
});

export const mostStepsRecordSchema = z.strictObject({
  date: calendarDateSchema,
  steps: z.int().min(1),
});

export const bestRunningWeekRecordSchema = z.strictObject({
  date: calendarDateSchema,
  distanceM: z.number().positive(),
});

export const mostGymSessionsRecordSchema = z.strictObject({
  date: calendarDateSchema,
  sessions: z.int().min(1),
});

export const recordsResponseSchema = z.strictObject({
  longestRun: longestRunRecordSchema.nullable(),
  bestSleep: bestSleepRecordSchema.nullable(),
  longestStreak: longestStreakRecordSchema.nullable(),
  lowestWeight: lowestWeightRecordSchema.nullable(),
  mostSteps: mostStepsRecordSchema.nullable(),
  bestRunningWeek: bestRunningWeekRecordSchema.nullable(),
  mostGymSessions: mostGymSessionsRecordSchema.nullable(),
});

export type LongestRunRecord = z.infer<typeof longestRunRecordSchema>;
export type BestSleepRecord = z.infer<typeof bestSleepRecordSchema>;
export type LongestStreakRecord = z.infer<typeof longestStreakRecordSchema>;
export type LowestWeightRecord = z.infer<typeof lowestWeightRecordSchema>;
export type MostStepsRecord = z.infer<typeof mostStepsRecordSchema>;
export type BestRunningWeekRecord = z.infer<typeof bestRunningWeekRecordSchema>;
export type MostGymSessionsRecord = z.infer<typeof mostGymSessionsRecordSchema>;
export type RecordsResponse = z.infer<typeof recordsResponseSchema>;
