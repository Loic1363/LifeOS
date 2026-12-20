import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { NO_DRINK_TIMES, drinkTimesSchema } from "./drink-times.js";
import { drinkServingSchema, drinkServingsSchema } from "./drinks.js";
import { outingSchema, outingsInputSchema } from "./outing.js";

export const WEIGHT_KG_MIN = 20;
export const WEIGHT_KG_MAX = 300;
export const WEIGHT_KG_STEP = 0.01;
export const SCORE_MIN = 1;
export const SCORE_MAX = 5;
export const MEMO_MAX_LENGTH = 2000;
export const DAY_RANGE_MAX_DAYS = 366;

export const weightKgSchema = z
  .number()
  .min(WEIGHT_KG_MIN)
  .max(WEIGHT_KG_MAX)
  .multipleOf(WEIGHT_KG_STEP);

export const scoreSchema = z.int().min(SCORE_MIN).max(SCORE_MAX);

export const memoSchema = z.string().max(MEMO_MAX_LENGTH);

export const dayPathSchema = z.strictObject({
  date: calendarDateSchema,
});

export const dayInputSchema = z.strictObject({
  weightKg: weightKgSchema.nullable().default(null),
  weightEstimated: z.boolean().default(false),
  drinks: drinkServingsSchema.default([]),
  drinkTimes: drinkTimesSchema.default(NO_DRINK_TIMES),
  outings: outingsInputSchema.default([]),
  mood: scoreSchema.nullable().default(null),
  energy: scoreSchema.nullable().default(null),
  memo: memoSchema.nullable().default(null),
});

export const dayTotalsSchema = z.strictObject({
  volumeMlByType: z.strictObject({
    water: z.int(),
    soda: z.int(),
    beer: z.int(),
    wine: z.int(),
    spirits: z.int(),
  }),
  coffeeCups: z.int(),
  alcoholicDrinks: z.int().min(0),
  alcoholicDrinksByType: z.strictObject({
    beer: z.int().min(0),
    wine: z.int().min(0),
    spirits: z.int().min(0),
  }),
  alcoholGrams: z.number(),
  alcoholUnits: z.number(),
  drinksKcal: z.number(),
  drinksBodyWeightKg: z.number(),
  alcoholicKcal: z.number(),
  sugaryKcal: z.number(),
});

export const dayResponseSchema = z.strictObject({
  date: calendarDateSchema,
  weightKg: z.number().nullable(),
  weightEstimated: z.boolean(),
  drinks: z.array(drinkServingSchema),
  drinkTimes: drinkTimesSchema,
  outings: z.array(outingSchema),
  mood: z.int().nullable(),
  energy: z.int().nullable(),
  memo: z.string().nullable(),
  logged: z.boolean(),
  totals: dayTotalsSchema,
});

export const daySummarySchema = z.strictObject({
  date: calendarDateSchema,
  logged: z.boolean(),
  weightKg: z.number().nullable(),
  weightEstimated: z.boolean(),
  mood: z.int().nullable(),
  energy: z.int().nullable(),
  outings: z.array(outingSchema),
  alcoholicDrinks: z.int().min(0),
  alcoholUnits: z.number(),
  coffeeCups: z.int(),
  waterMl: z.int(),
  sodaMl: z.int().min(0),
  alcoholicKcal: z.number().min(0),
  sugaryKcal: z.number().min(0),
  hasMemo: z.boolean(),
});

export const dayRangeQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const dayRangeResponseSchema = z.strictObject({
  days: z.array(daySummarySchema),
});

export const defaultDayResponseSchema = z.strictObject({
  date: calendarDateSchema,
});

export type DayPath = z.infer<typeof dayPathSchema>;
export type DayInput = z.input<typeof dayInputSchema>;
export type DayFields = z.output<typeof dayInputSchema>;
export type DayTotals = z.infer<typeof dayTotalsSchema>;
export type DayResponse = z.output<typeof dayResponseSchema>;
export type DaySummary = z.infer<typeof daySummarySchema>;
export type DayRangeQuery = z.infer<typeof dayRangeQuerySchema>;
export type DayRangeResponse = z.output<typeof dayRangeResponseSchema>;
export type DefaultDayResponse = z.infer<typeof defaultDayResponseSchema>;
