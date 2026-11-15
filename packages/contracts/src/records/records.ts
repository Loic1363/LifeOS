import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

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

export const recordsResponseSchema = z.strictObject({
  longestRun: longestRunRecordSchema.nullable(),
  bestSleep: bestSleepRecordSchema.nullable(),
  longestStreak: longestStreakRecordSchema.nullable(),
});

export type LongestRunRecord = z.infer<typeof longestRunRecordSchema>;
export type BestSleepRecord = z.infer<typeof bestSleepRecordSchema>;
export type LongestStreakRecord = z.infer<typeof longestStreakRecordSchema>;
export type RecordsResponse = z.infer<typeof recordsResponseSchema>;
