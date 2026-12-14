import { z } from "zod";
import { calendarDateSchema, isoWeekSchema } from "../common/calendar.js";

export const WEEKLY_TARGET_KEYS = [
  "gym",
  "englishEpisodes",
  "reading",
  "alcoholFreeDays",
  "running",
] as const;

export const weeklyTargetKeySchema = z.enum(WEEKLY_TARGET_KEYS);

export const weeklyTargetSchema = z.strictObject({
  key: weeklyTargetKeySchema,
  amount: z.number().min(0),
  target: z.number().min(0),
});

export const weeklyDrinksSchema = z.strictObject({
  count: z.int().min(0),
  limit: z.int().min(0),
});

export const weeklyTargetsResponseSchema = z.strictObject({
  isoWeek: isoWeekSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  through: calendarDateSchema,
  targets: z.array(weeklyTargetSchema),
  drinks: weeklyDrinksSchema,
});

export type WeeklyTargetKey = z.infer<typeof weeklyTargetKeySchema>;
export type WeeklyTarget = z.infer<typeof weeklyTargetSchema>;
export type WeeklyDrinks = z.infer<typeof weeklyDrinksSchema>;
export type WeeklyTargetsResponse = z.infer<typeof weeklyTargetsResponseSchema>;
