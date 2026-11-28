import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";

export const WEIGHT_RANGE_MAX_DAYS = 3653;

export const CORRIDOR_POSITIONS = ["inside", "ahead", "behind"] as const;

export const PLAN_POSITIONS = [
  "ahead",
  "on_track",
  "behind",
  "no_trend",
] as const;

export const PLAN_HEADLINES = [
  "on_track",
  "faster_than_planned",
  "catching_up",
  "slowing_down",
  "behind_plan",
  "not_enough_data",
] as const;

export const PLAN_HEADLINE_TONES = ["positive", "neutral", "negative"] as const;

export const TREND_WINDOW_DAYS = 28;
export const TREND_MIN_WEIGHTS = 4;
export const TREND_MIN_SPAN_DAYS = 14;
export const PLAN_POSITION_TOLERANCE_DAYS = 14;
export const PROJECTION_MAX_WEEKS = 52;

export const WEIGHT_THRESHOLD_FIRST_KG = 100;
export const WEIGHT_THRESHOLD_STEP_KG = 5;
export const WEIGHT_THRESHOLD_LAST_WITHOUT_TARGET_KG = 80;

export const weightRangeQuerySchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const loggedWeightSchema = z.strictObject({
  date: calendarDateSchema,
  weightKg: z.number(),
  estimated: z.boolean(),
});

export const weightsResponseSchema = z.strictObject({
  weights: z.array(loggedWeightSchema),
});

export const weightPlanSchema = z.strictObject({
  startDate: calendarDateSchema,
  startWeightKg: z.number(),
  targetDate: calendarDateSchema,
  targetWeightKg: z.number(),
});

export const corridorPointSchema = z.strictObject({
  date: calendarDateSchema,
  fastKg: z.number(),
  slowKg: z.number(),
  middleKg: z.number(),
});

export const weightJourneySchema = z.strictObject({
  startDate: calendarDateSchema.nullable(),
  startWeightKg: z.number().nullable(),
  latestDate: calendarDateSchema.nullable(),
  latestWeightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  progress: z.number().nullable(),
});

export const corridorPositionSchema = z.enum(CORRIDOR_POSITIONS);

export const weightPlanStatusSchema = z.strictObject({
  date: calendarDateSchema,
  weightKg: z.number(),
  fastKg: z.number(),
  slowKg: z.number(),
  position: corridorPositionSchema,
  requiredKgPerWeek: z.number().nullable(),
});

export const planPositionSchema = z.enum(PLAN_POSITIONS);

export const projectionPointSchema = z.strictObject({
  date: calendarDateSchema,
  weightKg: z.number(),
});

export const weightTrendSchema = z.strictObject({
  position: planPositionSchema.nullable(),
  kgPerWeek: z.number().nullable(),
  projectedDate: calendarDateSchema.nullable(),
  daysFromTargetDate: z.int().nullable(),
  points: z.array(projectionPointSchema),
});

export const corridorTodaySchema = z.strictObject({
  date: calendarDateSchema,
  fastKg: z.number(),
  slowKg: z.number(),
});

export const nextThresholdSchema = z.strictObject({
  thresholdKg: z.number(),
  fromKg: z.number(),
  remainingKg: z.number().min(0),
  progress: z.number().min(0).max(1),
  estimatedDate: calendarDateSchema.nullable(),
});

export const planHeadlineCodeSchema = z.enum(PLAN_HEADLINES);

export const planHeadlineToneSchema = z.enum(PLAN_HEADLINE_TONES);

export const planHeadlineSchema = z.strictObject({
  code: planHeadlineCodeSchema,
  tone: planHeadlineToneSchema,
});

export const weightPlanResponseSchema = z.strictObject({
  plan: weightPlanSchema.nullable(),
  headline: planHeadlineSchema.nullable(),
  points: z.array(corridorPointSchema),
  journey: weightJourneySchema,
  status: weightPlanStatusSchema.nullable(),
  corridorToday: corridorTodaySchema.nullable(),
  trend: weightTrendSchema,
  nextThreshold: nextThresholdSchema.nullable(),
});

export type WeightRangeQuery = z.infer<typeof weightRangeQuerySchema>;
export type LoggedWeight = z.infer<typeof loggedWeightSchema>;
export type WeightsResponse = z.infer<typeof weightsResponseSchema>;
export type WeightPlan = z.infer<typeof weightPlanSchema>;
export type CorridorPoint = z.infer<typeof corridorPointSchema>;
export type WeightJourney = z.infer<typeof weightJourneySchema>;
export type CorridorPosition = z.infer<typeof corridorPositionSchema>;
export type WeightPlanStatus = z.infer<typeof weightPlanStatusSchema>;
export type PlanPosition = z.infer<typeof planPositionSchema>;
export type ProjectionPoint = z.infer<typeof projectionPointSchema>;
export type WeightTrend = z.infer<typeof weightTrendSchema>;
export type CorridorToday = z.infer<typeof corridorTodaySchema>;
export type NextThreshold = z.infer<typeof nextThresholdSchema>;
export type PlanHeadlineCode = z.infer<typeof planHeadlineCodeSchema>;
export type PlanHeadlineTone = z.infer<typeof planHeadlineToneSchema>;
export type PlanHeadline = z.infer<typeof planHeadlineSchema>;
export type WeightPlanResponse = z.infer<typeof weightPlanResponseSchema>;
