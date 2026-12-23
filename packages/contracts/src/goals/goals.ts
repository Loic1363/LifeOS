import { z } from "zod";
import { calendarDateSchema, timeOfDaySchema } from "../common/calendar.js";

export const WEEKLY_DRINK_LIMIT_MIN = 0;
export const WEEKLY_DRINK_LIMIT_MAX = 50;
export const WEEKLY_DRINK_LIMIT_DEFAULT = 7;
export const WEEKLY_ALCOHOL_FREE_DAYS_MIN = 0;
export const WEEKLY_ALCOHOL_FREE_DAYS_MAX = 7;
export const WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT = 5;
export const TARGET_WEIGHT_KG_MIN = 20;
export const TARGET_WEIGHT_KG_MAX = 300;
export const TARGET_WEIGHT_KG_STEP = 0.01;
export const WEEKLY_WEIGHT_CHANGE_KG_MIN = -5;
export const WEEKLY_WEIGHT_CHANGE_KG_MAX = 5;
export const WEEKLY_WEIGHT_CHANGE_KG_STEP = 0.01;

export const WEEKLY_ENGLISH_EPISODES_MIN = 1;
export const WEEKLY_ENGLISH_EPISODES_MAX = 50;
export const WEEKLY_ENGLISH_EPISODES_DEFAULT = 5;
export const WEEKLY_ENGLISH_HOURS_MIN = 0.5;
export const WEEKLY_ENGLISH_HOURS_MAX = 100;
export const WEEKLY_ENGLISH_HOURS_STEP = 0.1;
export const WEEKLY_ENGLISH_HOURS_DEFAULT = 5;
export const WEEKLY_PAGES_READ_MIN = 1;
export const WEEKLY_PAGES_READ_MAX = 2000;
export const WEEKLY_PAGES_READ_DEFAULT = 100;
export const WEEKLY_NEW_SENSES_MIN = 1;
export const WEEKLY_NEW_SENSES_MAX = 500;
export const WEEKLY_NEW_SENSES_DEFAULT = 30;
export const WEEKLY_OUTINGS_MIN = 1;
export const WEEKLY_OUTINGS_MAX = 14;
export const WEEKLY_OUTINGS_DEFAULT = 2;
export const WEEKLY_GYM_SESSIONS_MIN = 1;
export const WEEKLY_GYM_SESSIONS_MAX = 7;
export const WEEKLY_GYM_SESSIONS_DEFAULT = 3;
export const NIGHTLY_SLEEP_MINUTES_MIN = 240;
export const NIGHTLY_SLEEP_MINUTES_MAX = 720;
export const NIGHTLY_SLEEP_MINUTES_STEP = 15;
export const NIGHTLY_SLEEP_MINUTES_DEFAULT = 480;
export const BEDTIME_DEFAULT = "23:00";

export const WEEKLY_RUNNING_KM_MIN = 0;
export const WEEKLY_RUNNING_KM_MAX = 300;
export const WEEKLY_RUNNING_KM_STEP = 0.1;

export const weeklyDrinkLimitSchema = z
  .int()
  .min(WEEKLY_DRINK_LIMIT_MIN)
  .max(WEEKLY_DRINK_LIMIT_MAX);

export const weeklyAlcoholFreeDaysSchema = z
  .int()
  .min(WEEKLY_ALCOHOL_FREE_DAYS_MIN)
  .max(WEEKLY_ALCOHOL_FREE_DAYS_MAX);

export const targetWeightKgSchema = z
  .number()
  .min(TARGET_WEIGHT_KG_MIN)
  .max(TARGET_WEIGHT_KG_MAX)
  .multipleOf(TARGET_WEIGHT_KG_STEP);

export const weeklyWeightChangeKgSchema = z
  .number()
  .min(WEEKLY_WEIGHT_CHANGE_KG_MIN)
  .max(WEEKLY_WEIGHT_CHANGE_KG_MAX)
  .multipleOf(WEEKLY_WEIGHT_CHANGE_KG_STEP);

export const weeklyRunningKmSchema = z
  .number()
  .min(WEEKLY_RUNNING_KM_MIN)
  .max(WEEKLY_RUNNING_KM_MAX)
  .multipleOf(WEEKLY_RUNNING_KM_STEP);

export const weeklyEnglishEpisodesSchema = z
  .int()
  .min(WEEKLY_ENGLISH_EPISODES_MIN)
  .max(WEEKLY_ENGLISH_EPISODES_MAX);

export const weeklyEnglishHoursSchema = z
  .number()
  .min(WEEKLY_ENGLISH_HOURS_MIN)
  .max(WEEKLY_ENGLISH_HOURS_MAX)
  .multipleOf(WEEKLY_ENGLISH_HOURS_STEP);

export const weeklyPagesReadSchema = z
  .int()
  .min(WEEKLY_PAGES_READ_MIN)
  .max(WEEKLY_PAGES_READ_MAX);

export const weeklyNewSensesSchema = z
  .int()
  .min(WEEKLY_NEW_SENSES_MIN)
  .max(WEEKLY_NEW_SENSES_MAX);

export const weeklyOutingsSchema = z
  .int()
  .min(WEEKLY_OUTINGS_MIN)
  .max(WEEKLY_OUTINGS_MAX);

export const weeklyGymSessionsSchema = z
  .int()
  .min(WEEKLY_GYM_SESSIONS_MIN)
  .max(WEEKLY_GYM_SESSIONS_MAX);

export const nightlySleepMinutesSchema = z
  .int()
  .min(NIGHTLY_SLEEP_MINUTES_MIN)
  .max(NIGHTLY_SLEEP_MINUTES_MAX)
  .multipleOf(NIGHTLY_SLEEP_MINUTES_STEP);

export const bedtimeSchema = timeOfDaySchema;

export const goalsSchema = z.strictObject({
  weeklyDrinkLimit: weeklyDrinkLimitSchema.nullable().default(null),
  weeklyAlcoholFreeDays: weeklyAlcoholFreeDaysSchema.nullable().default(null),
  weeklyRunningKm: weeklyRunningKmSchema.nullable().default(null),
  weeklyEnglishEpisodes: weeklyEnglishEpisodesSchema.nullable().default(null),
  weeklyEnglishHours: weeklyEnglishHoursSchema.nullable().default(null),
  weeklyPagesRead: weeklyPagesReadSchema.nullable().default(null),
  weeklyNewSenses: weeklyNewSensesSchema.nullable().default(null),
  weeklyOutings: weeklyOutingsSchema.nullable().default(null),
  weeklyGymSessions: weeklyGymSessionsSchema.nullable().default(null),
  nightlySleepMinutes: nightlySleepMinutesSchema.nullable().default(null),
  bedtime: bedtimeSchema.nullable().default(null),
  planStartDate: calendarDateSchema.nullable().default(null),
  planStartWeightKg: targetWeightKgSchema.nullable().default(null),
  targetWeightKg: targetWeightKgSchema.nullable().default(null),
  targetWeightDate: calendarDateSchema.nullable().default(null),
  weeklyWeightChangeKg: weeklyWeightChangeKgSchema.nullable().default(null),
});

export type GoalsInput = z.input<typeof goalsSchema>;
export type GoalsResponse = z.output<typeof goalsSchema>;
