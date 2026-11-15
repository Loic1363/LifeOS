import { z } from "zod";
import { calendarDateSchema, isoWeekSchema } from "../common/calendar.js";

export const DAYS_PER_WEEK = 7;
export const WEEK_RANGE_MAX_WEEKS = 104;

export const weekPathSchema = z.strictObject({
  isoWeek: isoWeekSchema,
});

export const weekProgressQuerySchema = z.strictObject({
  through: calendarDateSchema.optional(),
});

export const weekRangeQuerySchema = z.strictObject({
  from: isoWeekSchema,
  to: isoWeekSchema,
});

export const weekAlcoholProgressSchema = z.strictObject({
  drinks: z.int().min(0),
  limitDrinks: z.int().min(0).nullable(),
  overLimit: z.boolean().nullable(),
  beerMl: z.int().min(0),
  unitsUsed: z.number(),
  alcoholFreeDays: z.int().min(0).max(DAYS_PER_WEEK),
  alcoholFreeDaysTarget: z.int().min(0).max(DAYS_PER_WEEK).nullable(),
  alcoholFreeWeeksInARow: z.int().min(0),
});

export const weekWeightProgressSchema = z.strictObject({
  startWeightKg: z.number().nullable(),
  endWeightKg: z.number().nullable(),
  changeKg: z.number().nullable(),
  targetChangeKg: z.number().nullable(),
  differenceKg: z.number().nullable(),
});

export const weekDrinksEnergySchema = z.strictObject({
  kcal: z.number(),
  bodyWeightKg: z.number(),
  alcoholicKcal: z.number(),
  alcoholicBodyWeightKg: z.number(),
  sugaryKcal: z.number(),
});

const weekFigureFields = {
  drinks: z.int().min(0),
  beerMl: z.int().min(0),
  alcoholFreeDays: z.int().min(0).max(DAYS_PER_WEEK),
  alcoholUnits: z.number(),
  alcoholicKcal: z.number(),
  drinksKcal: z.number(),
  weightChangeKg: z.number().nullable(),
  loggedDays: z.int().min(0).max(DAYS_PER_WEEK),
};

export const weekFiguresSchema = z.strictObject(weekFigureFields);

export const previousWeekFiguresSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  ...weekFigureFields,
});

export const weekChangesSchema = z.strictObject({
  drinks: z.int(),
  alcoholUnits: z.number(),
  alcoholUnitsFraction: z.number().nullable(),
  alcoholicKcal: z.number(),
  drinksKcal: z.number(),
  weightChangeKg: z.number().nullable(),
  loggedDays: z.int(),
});

export const weekComparisonSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  days: z.int().min(1).max(DAYS_PER_WEEK),
  complete: z.boolean(),
  current: weekFiguresSchema,
  previous: previousWeekFiguresSchema,
  changes: weekChangesSchema,
});

export const weekProgressResponseSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  loggedDays: z.int().min(0).max(DAYS_PER_WEEK),
  alcohol: weekAlcoholProgressSchema,
  weight: weekWeightProgressSchema,
  drinksEnergy: weekDrinksEnergySchema,
  comparison: weekComparisonSchema,
});

export const weekRangeResponseSchema = z.strictObject({
  weeks: z.array(weekProgressResponseSchema),
});

export type WeekPath = z.infer<typeof weekPathSchema>;
export type WeekProgressQuery = z.infer<typeof weekProgressQuerySchema>;
export type WeekRangeQuery = z.infer<typeof weekRangeQuerySchema>;
export type WeekAlcoholProgress = z.infer<typeof weekAlcoholProgressSchema>;
export type WeekWeightProgress = z.infer<typeof weekWeightProgressSchema>;
export type WeekDrinksEnergy = z.infer<typeof weekDrinksEnergySchema>;
export type WeekFigures = z.infer<typeof weekFiguresSchema>;
export type PreviousWeekFigures = z.infer<typeof previousWeekFiguresSchema>;
export type WeekChanges = z.infer<typeof weekChangesSchema>;
export type WeekComparison = z.infer<typeof weekComparisonSchema>;
export type WeekProgressResponse = z.infer<typeof weekProgressResponseSchema>;
export type WeekRangeResponse = z.infer<typeof weekRangeResponseSchema>;
