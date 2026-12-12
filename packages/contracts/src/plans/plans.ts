import { z } from "zod";
import { calendarDateSchema, timeOfDaySchema } from "../common/calendar.js";

export const PLAN_CATEGORIES = [
  "home",
  "gym",
  "running",
  "reading",
  "series",
  "other",
] as const;
export const PLAN_RHYTHM_KINDS = ["weekdays", "frequency"] as const;
export const PLAN_GOAL_PERIODS = ["week", "month"] as const;
export const PLAN_GOAL_UNITS = [
  "times",
  "pages",
  "episodes",
  "books",
  "kilometres",
  "runs",
] as const;
export const PLAN_PERIOD_STANDINGS = [
  "open",
  "done",
  "declined",
  "missed",
] as const;
export const PLAN_LINK_KINDS = ["routine", "series", "book"] as const;
export const PLAN_STATUSES = ["active", "paused", "archived"] as const;
export const PLAN_OCCURRENCE_STATES = [
  "planned",
  "done",
  "declined",
  "postponed",
  "missed",
] as const;
export const PLAN_RESOLVERS = ["manual", "automatic"] as const;
export const PLAN_OCCURRENCE_ACTIONS = [
  "done",
  "decline",
  "postpone",
  "miss",
  "reset",
] as const;
export const PLAN_STATISTICS_WEEKS = [4, 12, 26, 52] as const;
export const PLAN_STATISTICS_WEEKS_DEFAULT = 12;
export const PLAN_NAME_MIN_LENGTH = 1;
export const PLAN_NAME_MAX_LENGTH = 60;
export const PLAN_WEEKDAY_MIN = 1;
export const PLAN_WEEKDAY_MAX = 7;
export const PLAN_EVERY_WEEKS_MIN = 1;
export const PLAN_FIXED_DAYS_EVERY_WEEKS_MAX = 12;
export const PLAN_FREQUENCY_EVERY_WEEKS_MAX = 4;
export const PLAN_WEEKS_COUNTED_IN_A_MONTH = 4;
export const PLAN_GOAL_AMOUNT_MAX = 10_000;
export const PLAN_NEXT_DATES_SHOWN = 5;
export const PLAN_TARGET_KM_MAX = 1000;
export const PLAN_KILOMETRE_STEP = 0.1;
export const PLAN_GOAL_UNITS_BY_CATEGORY: Readonly<
  Record<
    (typeof PLAN_CATEGORIES)[number],
    readonly (typeof PLAN_GOAL_UNITS)[number][]
  >
> = {
  home: ["times"],
  gym: ["times"],
  running: ["times", "kilometres"],
  reading: ["times", "pages", "books"],
  series: ["times", "episodes"],
  other: ["times"],
};
export const PLAN_LINK_KIND_BY_CATEGORY: Readonly<
  Record<
    (typeof PLAN_CATEGORIES)[number],
    (typeof PLAN_LINK_KINDS)[number] | null
  >
> = {
  home: null,
  gym: "routine",
  running: null,
  reading: "book",
  series: "series",
  other: null,
};

const recordIdSchema = z.int().min(1);
const countSchema = z.int().min(0);
const shareSchema = z.number().min(0).max(1);
const amountSchema = z.number().min(0);

export const planCategorySchema = z.enum(PLAN_CATEGORIES);
export const planGoalPeriodSchema = z.enum(PLAN_GOAL_PERIODS);
export const planGoalUnitSchema = z.enum(PLAN_GOAL_UNITS);
export const planLinkKindSchema = z.enum(PLAN_LINK_KINDS);
export const planStatusSchema = z.enum(PLAN_STATUSES);
export const planOccurrenceStateSchema = z.enum(PLAN_OCCURRENCE_STATES);
export const planResolverSchema = z.enum(PLAN_RESOLVERS);
export const planPeriodStandingSchema = z.enum(PLAN_PERIOD_STANDINGS);
export const planOccurrenceActionSchema = z.enum(PLAN_OCCURRENCE_ACTIONS);

export const planNameSchema = z
  .string()
  .min(PLAN_NAME_MIN_LENGTH)
  .max(PLAN_NAME_MAX_LENGTH);

export const planWeekdaysRhythmSchema = z.strictObject({
  kind: z.literal("weekdays"),
  weekdays: z
    .array(z.int().min(PLAN_WEEKDAY_MIN).max(PLAN_WEEKDAY_MAX))
    .min(1)
    .max(PLAN_WEEKDAY_MAX),
  everyWeeks: z
    .int()
    .min(PLAN_EVERY_WEEKS_MIN)
    .max(PLAN_FIXED_DAYS_EVERY_WEEKS_MAX)
    .default(PLAN_EVERY_WEEKS_MIN),
  startTime: timeOfDaySchema.nullable().default(null),
  endTime: timeOfDaySchema.nullable().default(null),
  endsOn: calendarDateSchema.nullable().default(null),
});

export const planFrequencyRhythmSchema = z.strictObject({
  kind: z.literal("frequency"),
  period: planGoalPeriodSchema,
  everyWeeks: z
    .int()
    .min(PLAN_EVERY_WEEKS_MIN)
    .max(PLAN_FREQUENCY_EVERY_WEEKS_MAX)
    .default(PLAN_EVERY_WEEKS_MIN),
  unit: planGoalUnitSchema,
  amount: z.number().positive().max(PLAN_GOAL_AMOUNT_MAX),
});

export const planRhythmSchema = z.discriminatedUnion("kind", [
  planWeekdaysRhythmSchema,
  planFrequencyRhythmSchema,
]);

export const planLinkSchema = z.strictObject({
  kind: planLinkKindSchema,
  id: recordIdSchema,
});

const planFields = {
  category: planCategorySchema,
  name: planNameSchema,
  link: planLinkSchema.nullable().default(null),
  rhythm: planRhythmSchema,
  targetKm: z
    .number()
    .positive()
    .max(PLAN_TARGET_KM_MAX)
    .nullable()
    .default(null),
};

export const planInputSchema = z.strictObject(planFields);

export const newPlanInputSchema = z.strictObject({
  ...planFields,
  startsOn: calendarDateSchema.nullable().default(null),
});

export const planStatusInputSchema = z.strictObject({
  status: planStatusSchema,
});

export const planPreviewInputSchema = z.strictObject({
  ...planFields,
  planId: recordIdSchema.nullable().default(null),
});

export const planPreviewPeriodSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
  amount: z.number().positive(),
});

export const planPreviewResponseSchema = z.strictObject({
  dates: z.array(calendarDateSchema),
  periods: z.array(planPreviewPeriodSchema),
});

export const planPresetSchema = z.strictObject({
  key: z.string().min(1),
  ...planFields,
});

export const planPresetsResponseSchema = z.strictObject({
  presets: z.array(planPresetSchema),
});

export const planGoalProgressSchema = z.strictObject({
  period: planGoalPeriodSchema,
  unit: planGoalUnitSchema,
  target: amountSchema,
  amount: amountSchema,
  percent: z.int().min(0),
});

const dateSpanSchema = z.strictObject({
  from: calendarDateSchema,
  to: calendarDateSchema,
});

export const planOccurrenceSchema = z.strictObject({
  planId: recordIdSchema,
  category: planCategorySchema,
  title: z.string().min(1),
  dueOn: calendarDateSchema,
  plannedOn: calendarDateSchema,
  shownOn: calendarDateSchema,
  windowStart: calendarDateSchema,
  windowEnd: calendarDateSchema,
  state: planOccurrenceStateSchema,
  doneOn: calendarDateSchema.nullable(),
  declinedOn: calendarDateSchema.nullable(),
  resolvedBy: planResolverSchema.nullable(),
  postponedFrom: calendarDateSchema.nullable(),
  onAnyDay: z.boolean(),
  startTime: timeOfDaySchema.nullable(),
  endTime: timeOfDaySchema.nullable(),
  targetKm: z.number().positive().nullable(),
  goal: planGoalProgressSchema.nullable(),
  routineId: recordIdSchema.nullable(),
  actions: z.array(planOccurrenceActionSchema),
  doneWithin: dateSpanSchema.nullable(),
  postponeWithin: dateSpanSchema.nullable(),
});

export const planPeriodSchema = z.strictObject({
  planId: recordIdSchema,
  category: planCategorySchema,
  title: z.string().min(1),
  from: calendarDateSchema,
  to: calendarDateSchema,
  unit: planGoalUnitSchema,
  target: amountSchema,
  amount: amountSchema,
  percent: z.int().min(0),
  declined: countSchema,
  missed: countSchema,
  standing: planPeriodStandingSchema,
  reachedOn: calendarDateSchema.nullable(),
  toActOn: planOccurrenceSchema.nullable(),
});

export const planStreakSchema = z.strictObject({
  current: countSchema,
  best: countSchema,
});

export const planRecentOccurrenceSchema = z.strictObject({
  dueOn: calendarDateSchema,
  shownOn: calendarDateSchema,
  state: planOccurrenceStateSchema,
  postponed: z.boolean(),
});

export const planSchema = z.strictObject({
  id: recordIdSchema,
  ...planFields,
  link: planLinkSchema.nullable(),
  targetKm: z.number().positive().nullable(),
  linkName: z.string().nullable(),
  status: planStatusSchema,
  activeFrom: calendarDateSchema,
  pausedOn: calendarDateSchema.nullable(),
  archivedOn: calendarDateSchema.nullable(),
  next: planOccurrenceSchema.nullable(),
  period: planPeriodSchema.nullable(),
  streak: planStreakSchema,
  recent: z.array(planRecentOccurrenceSchema),
});

export const plansResponseSchema = z.strictObject({
  today: calendarDateSchema,
  plans: z.array(planSchema),
});

export const planDayQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
});

export const planDayResponseSchema = z.strictObject({
  date: calendarDateSchema,
  today: calendarDateSchema,
  hasPlans: z.boolean(),
  items: z.array(planOccurrenceSchema),
  periods: z.array(planPeriodSchema),
  next: planOccurrenceSchema.nullable(),
});

export const planOccurrencePathSchema = z.strictObject({
  id: z.string().regex(/^[1-9]\d{0,8}$/, "must be a positive whole number"),
  dueOn: calendarDateSchema,
});

export const planOccurrenceActionInputSchema = z.strictObject({
  action: planOccurrenceActionSchema,
  doneOn: calendarDateSchema.nullable().default(null),
  to: calendarDateSchema.nullable().default(null),
});

export const planOccurrenceResponseSchema = z.strictObject({
  occurrence: planOccurrenceSchema.nullable(),
});

export const planStatisticsQuerySchema = z.strictObject({
  weeks: z
    .string()
    .regex(/^\d{1,2}$/, "must be a number of weeks")
    .optional(),
});

export const planOutcomeCountsSchema = z.strictObject({
  done: countSchema,
  declined: countSchema,
  missed: countSchema,
  postponed: countSchema,
});

export const planOutcomeRatesSchema = z.strictObject({
  success: shareSchema.nullable(),
  declined: shareSchema.nullable(),
  missed: shareSchema.nullable(),
});

export const planWeekdayKeepingSchema = z.strictObject({
  weekday: z.int().min(PLAN_WEEKDAY_MIN).max(PLAN_WEEKDAY_MAX),
  done: countSchema,
  settled: countSchema,
});

export const planWeekOutcomesSchema = z.strictObject({
  weekStart: calendarDateSchema,
  ...planOutcomeCountsSchema.shape,
});

export const planGoalPeriodResultSchema = z.strictObject({
  periodStart: calendarDateSchema,
  periodEnd: calendarDateSchema,
  amount: amountSchema,
  target: amountSchema,
  state: planOccurrenceStateSchema,
});

export const planStatisticsEntrySchema = z.strictObject({
  id: recordIdSchema,
  category: planCategorySchema,
  name: planNameSchema,
  linkName: z.string().nullable(),
  status: planStatusSchema,
  rhythm: planRhythmSchema,
  counts: planOutcomeCountsSchema,
  rates: planOutcomeRatesSchema,
  streak: planStreakSchema,
  periods: z.array(planGoalPeriodResultSchema),
});

export const planStatisticsResponseSchema = z.strictObject({
  today: calendarDateSchema,
  weeks: z.int().min(1),
  from: calendarDateSchema,
  to: calendarDateSchema,
  overall: z.strictObject({
    counts: planOutcomeCountsSchema,
    rates: planOutcomeRatesSchema,
    bestStreak: countSchema,
    bestWeekday: z.int().min(PLAN_WEEKDAY_MIN).max(PLAN_WEEKDAY_MAX).nullable(),
    weekdays: z.array(planWeekdayKeepingSchema),
    weeks: z.array(planWeekOutcomesSchema),
  }),
  plans: z.array(planStatisticsEntrySchema),
});

export type PlanCategory = z.infer<typeof planCategorySchema>;
export type PlanGoalPeriod = z.infer<typeof planGoalPeriodSchema>;
export type PlanGoalUnit = z.infer<typeof planGoalUnitSchema>;
export type PlanLinkKind = z.infer<typeof planLinkKindSchema>;
export type PlanStatus = z.infer<typeof planStatusSchema>;
export type PlanOccurrenceState = z.infer<typeof planOccurrenceStateSchema>;
export type PlanResolver = z.infer<typeof planResolverSchema>;
export type PlanOccurrenceAction = z.infer<typeof planOccurrenceActionSchema>;
export type PlanRhythm = z.infer<typeof planRhythmSchema>;
export type PlanRhythmFields = z.input<typeof planRhythmSchema>;
export type PlanLink = z.infer<typeof planLinkSchema>;
export type PlanInput = z.infer<typeof planInputSchema>;
export type PlanFields = z.input<typeof planInputSchema>;
export type NewPlanInput = z.infer<typeof newPlanInputSchema>;
export type NewPlanFields = z.input<typeof newPlanInputSchema>;
export type PlanStatusInput = z.infer<typeof planStatusInputSchema>;
export type PlanPreviewInput = z.infer<typeof planPreviewInputSchema>;
export type PlanPreviewFields = z.input<typeof planPreviewInputSchema>;
export type PlanPreviewPeriod = z.infer<typeof planPreviewPeriodSchema>;
export type PlanPreviewResponse = z.infer<typeof planPreviewResponseSchema>;
export type PlanPeriodStanding = z.infer<typeof planPeriodStandingSchema>;
export type PlanPeriod = z.infer<typeof planPeriodSchema>;
export type PlanPreset = z.infer<typeof planPresetSchema>;
export type PlanPresetsResponse = z.infer<typeof planPresetsResponseSchema>;
export type PlanGoalProgress = z.infer<typeof planGoalProgressSchema>;
export type PlanOccurrence = z.infer<typeof planOccurrenceSchema>;
export type PlanStreak = z.infer<typeof planStreakSchema>;
export type PlanRecentOccurrence = z.infer<typeof planRecentOccurrenceSchema>;
export type Plan = z.infer<typeof planSchema>;
export type PlansResponse = z.infer<typeof plansResponseSchema>;
export type PlanDayQuery = z.infer<typeof planDayQuerySchema>;
export type PlanDayResponse = z.infer<typeof planDayResponseSchema>;
export type PlanOccurrencePath = z.infer<typeof planOccurrencePathSchema>;
export type PlanOccurrenceActionInput = z.infer<
  typeof planOccurrenceActionInputSchema
>;
export type PlanOccurrenceActionFields = z.input<
  typeof planOccurrenceActionInputSchema
>;
export type PlanOccurrenceResponse = z.infer<
  typeof planOccurrenceResponseSchema
>;
export type PlanStatisticsQuery = z.infer<typeof planStatisticsQuerySchema>;
export type PlanOutcomeCounts = z.infer<typeof planOutcomeCountsSchema>;
export type PlanOutcomeRates = z.infer<typeof planOutcomeRatesSchema>;
export type PlanWeekdayKeeping = z.infer<typeof planWeekdayKeepingSchema>;
export type PlanWeekOutcomes = z.infer<typeof planWeekOutcomesSchema>;
export type PlanGoalPeriodResult = z.infer<typeof planGoalPeriodResultSchema>;
export type PlanStatisticsEntry = z.infer<typeof planStatisticsEntrySchema>;
export type PlanStatisticsResponse = z.infer<
  typeof planStatisticsResponseSchema
>;
