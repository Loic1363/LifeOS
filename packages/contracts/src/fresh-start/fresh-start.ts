import { z } from "zod";
import { calendarDateSchema, instantSchema } from "../common/calendar.js";
import { weightKgSchema } from "../day/day.js";
import {
  backupReferenceSchema,
  operationSchema,
} from "../updates/operations.js";
import { updatesPasswordSchema } from "../updates/updates.js";

export const RESET_CATEGORIES = [
  "drinks",
  "outings",
  "gym",
  "daily",
  "milestones",
  "plans",
] as const;

export const RESET_CONFIRMATION = "RESET";
export const RESET_UNDO_DAYS = 7;
export const SCORE_BUILD_UP_DAYS = 30;

export const RESET_UNDO_STATES = [
  "available",
  "expired",
  "unavailable",
] as const;

export const resetCategorySchema = z.enum(RESET_CATEGORIES);

export const resetCategoriesSchema = z
  .array(resetCategorySchema)
  .max(RESET_CATEGORIES.length)
  .refine((categories) => new Set(categories).size === categories.length, {
    message: "must name each category once",
  });

export const resetUndoSchema = z.strictObject({
  state: z.enum(RESET_UNDO_STATES),
  until: instantSchema,
  reason: z.string().max(500).nullable(),
});

export const freshStartResetSchema = z.strictObject({
  performedAt: instantSchema,
  startDate: calendarDateSchema,
  categories: z.array(resetCategorySchema),
  backup: backupReferenceSchema,
  todayWeightKg: z.number(),
  estimatedDays: z.int().min(0),
  undo: resetUndoSchema,
});

export const categoryStartsSchema = z.strictObject({
  drinks: calendarDateSchema.nullable(),
  outings: calendarDateSchema.nullable(),
  gym: calendarDateSchema.nullable(),
  daily: calendarDateSchema.nullable(),
  milestones: calendarDateSchema.nullable(),
  plans: calendarDateSchema.nullable(),
});

export const scoreBuildUpSchema = z.strictObject({
  day: z.int().min(1),
  days: z.int().min(1),
});

export const freshStartResponseSchema = z.strictObject({
  today: calendarDateSchema,
  available: z.boolean(),
  unavailableReason: z.string().max(500).nullable(),
  trackingStartDate: calendarDateSchema.nullable(),
  categoryStarts: categoryStartsSchema,
  lastWeight: z
    .strictObject({ date: calendarDateSchema, weightKg: z.number() })
    .nullable(),
  todayWeightKg: z.number().nullable(),
  missingWeightDays: z.int().min(0),
  lastReset: freshStartResetSchema.nullable(),
  scoreBuildUp: scoreBuildUpSchema.nullable(),
});

export const resetInputSchema = z.strictObject({
  categories: resetCategoriesSchema,
  todayWeightKg: weightKgSchema,
  confirmation: z.literal(RESET_CONFIRMATION),
  password: updatesPasswordSchema,
});

export const undoResetInputSchema = z.strictObject({
  password: updatesPasswordSchema,
});

export const undoResetResponseSchema = operationSchema;

export type ResetCategory = (typeof RESET_CATEGORIES)[number];
export type ResetUndoState = (typeof RESET_UNDO_STATES)[number];
export type ResetUndo = z.infer<typeof resetUndoSchema>;
export type FreshStartReset = z.infer<typeof freshStartResetSchema>;
export type CategoryStarts = z.infer<typeof categoryStartsSchema>;
export type ScoreBuildUp = z.infer<typeof scoreBuildUpSchema>;
export type FreshStartResponse = z.infer<typeof freshStartResponseSchema>;
export type ResetInput = z.infer<typeof resetInputSchema>;
export type UndoResetInput = z.infer<typeof undoResetInputSchema>;
