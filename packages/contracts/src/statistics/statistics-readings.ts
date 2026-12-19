import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { languageSchema } from "../settings/settings.js";
import {
  STATISTICS_SERIES,
  type STATISTICS_AREAS,
  statisticsAreaSchema,
  statisticsSeriesKeySchema,
} from "./statistics-insights.js";

export const STATISTICS_COMPARISON_MINIMUM_DAYS = 5;
export const STATISTICS_ADJUSTMENT_MINIMUM_DAYS = 14;
export const STATISTICS_BEST_DAYS_MINIMUM_DAYS = 20;
export const STATISTICS_AFTERMATH_DAYS = 4;
export const STATISTICS_AFTERMATH_MOST_OUTCOMES = 4;
export const STATISTICS_PROGRESS_WINDOW_DAYS = 14;
export const STATISTICS_PROGRESS_MINIMUM_DAYS = 7;

export const STATISTICS_HABITS = [
  "anyAlcoholicDrink",
  "severalAlcoholicDrinks",
  "severalCoffees",
  "manySteps",
  "run",
  "gymSession",
  "outing",
  "englishTime",
  "pagesRead",
  "shortNight",
] as const;

export const STATISTICS_AREA_OF_HABIT: Readonly<
  Record<(typeof STATISTICS_HABITS)[number], (typeof STATISTICS_AREAS)[number]>
> = {
  anyAlcoholicDrink: "drinks",
  severalAlcoholicDrinks: "drinks",
  severalCoffees: "drinks",
  manySteps: "activity",
  run: "activity",
  gymSession: "gym",
  outing: "social",
  englishTime: "learning",
  pagesRead: "learning",
  shortNight: "sleep",
};

export const STATISTICS_BEST_DAY_MEASURES = [
  "mood",
  "energy",
  "sleepScore",
] as const satisfies readonly (typeof STATISTICS_SERIES)[number][];

export const STATISTICS_DEFAULT_MEASURE = "sleepScore";
export const STATISTICS_DEFAULT_BEST_DAY_MEASURE = "mood";
export const STATISTICS_DEFAULT_TRIGGER = "severalAlcoholicDrinks";
export const STATISTICS_DEFAULT_OUTCOMES = [
  "sleepScore",
  "restingHeartRate",
  "energy",
  "mood",
] as const satisfies readonly (typeof STATISTICS_SERIES)[number][];

export const STATISTICS_READING_STATES = [
  "noData",
  "tooFewDays",
  "tooAlike",
  "enough",
] as const;

export const STATISTICS_VERDICTS = [
  "better",
  "worse",
  "changed",
  "unchanged",
  "uncertain",
  "tooFewDays",
] as const;

export const statisticsHabitSchema = z.enum(STATISTICS_HABITS);
export const statisticsBestDayMeasureSchema = z.enum(
  STATISTICS_BEST_DAY_MEASURES,
);
export const statisticsVerdictSchema = z.enum(STATISTICS_VERDICTS);

export const statisticsDriversQuerySchema = z.strictObject({
  measure: statisticsSeriesKeySchema.default(STATISTICS_DEFAULT_MEASURE),
  language: languageSchema.optional(),
});

export const statisticsBestDaysQuerySchema = z.strictObject({
  measure: statisticsBestDayMeasureSchema.default(
    STATISTICS_DEFAULT_BEST_DAY_MEASURE,
  ),
  language: languageSchema.optional(),
});

export const statisticsAftermathQuerySchema = z.strictObject({
  trigger: statisticsHabitSchema.default(STATISTICS_DEFAULT_TRIGGER),
  language: languageSchema.optional(),
  outcomes: z
    .string()
    .default(STATISTICS_DEFAULT_OUTCOMES.join(","))
    .transform((text) => text.split(","))
    .pipe(
      z
        .array(statisticsSeriesKeySchema)
        .max(STATISTICS_AFTERMATH_MOST_OUTCOMES)
        .refine(
          (outcomes) => new Set(outcomes).size === outcomes.length,
          "must not name the same series twice",
        ),
    ),
});

export const statisticsProgressQuerySchema = z.strictObject({
  language: languageSchema.optional(),
});

export const statisticsGroupSchema = z.strictObject({
  average: z.number().min(0).nullable(),
  days: z.int().min(0),
});

export const statisticsDifferenceSchema = z.strictObject({
  value: z.number(),
  low: z.number(),
  high: z.number(),
  clear: z.boolean(),
  text: z.string().min(1),
  intervalText: z.string().min(1),
});

const countedSince = {
  start: calendarDateSchema,
  to: calendarDateSchema,
  days: z.int().min(1),
  state: z.enum(STATISTICS_READING_STATES),
};

export const statisticsHabitComparisonSchema = z.strictObject({
  habit: statisticsHabitSchema,
  area: statisticsAreaSchema,
  after: statisticsGroupSchema,
  without: statisticsGroupSchema,
  difference: statisticsDifferenceSchema.nullable(),
});

export const statisticsDriversResponseSchema = z.strictObject({
  ...countedSince,
  measure: statisticsSeriesKeySchema,
  sentence: z.string().min(1),
  habits: z.array(statisticsHabitComparisonSchema),
  skipped: z.array(statisticsHabitSchema),
});

export const statisticsBestDayGroupSchema = z.strictObject({
  limit: z.number().min(0),
  days: z.int().min(STATISTICS_COMPARISON_MINIMUM_DAYS),
});

export const statisticsBestDaySeriesSchema = z.strictObject({
  key: statisticsSeriesKeySchema,
  momentText: z.string().min(1),
  measuredTogether: z.boolean(),
  best: statisticsGroupSchema,
  worst: statisticsGroupSchema,
  difference: statisticsDifferenceSchema.nullable(),
});

export const statisticsBestDaysResponseSchema = z.strictObject({
  ...countedSince,
  measure: statisticsBestDayMeasureSchema,
  sentence: z.string().min(1),
  daysNeeded: z.int().min(0),
  best: statisticsBestDayGroupSchema.nullable(),
  worst: statisticsBestDayGroupSchema.nullable(),
  series: z.array(statisticsBestDaySeriesSchema),
});

export const statisticsAftermathCellSchema = z.strictObject({
  momentText: z.string().min(1),
  after: statisticsGroupSchema,
  difference: statisticsDifferenceSchema.nullable(),
  strength: z.number().min(0).max(1),
});

export const statisticsAftermathRowSchema = z.strictObject({
  outcome: statisticsSeriesKeySchema,
  measuredTogether: z.boolean(),
  baseline: statisticsGroupSchema,
  cells: z.array(statisticsAftermathCellSchema),
});

export const statisticsAftermathResponseSchema = z.strictObject({
  ...countedSince,
  trigger: statisticsHabitSchema,
  triggerDays: z.int().min(0),
  sentence: z.string().min(1),
  rows: z
    .array(statisticsAftermathRowSchema)
    .max(STATISTICS_AFTERMATH_MOST_OUTCOMES),
});

export const statisticsProgressSeriesSchema = z.strictObject({
  key: statisticsSeriesKeySchema,
  first: statisticsGroupSchema,
  last: statisticsGroupSchema,
  difference: statisticsDifferenceSchema.nullable(),
  verdict: statisticsVerdictSchema,
});

export const statisticsProgressAreaSchema = z.strictObject({
  area: statisticsAreaSchema,
  series: z.array(statisticsProgressSeriesSchema).min(1),
});

export const statisticsProgressResponseSchema = z.strictObject({
  ...countedSince,
  daysRemaining: z.int().min(0),
  sentence: z.string().min(1),
  areas: z.array(statisticsProgressAreaSchema),
});

export type StatisticsHabit = z.infer<typeof statisticsHabitSchema>;
export type StatisticsBestDayMeasure = z.infer<
  typeof statisticsBestDayMeasureSchema
>;
export type StatisticsReadingState = (typeof STATISTICS_READING_STATES)[number];
export type StatisticsVerdict = z.infer<typeof statisticsVerdictSchema>;
export type StatisticsDriversQuery = z.infer<
  typeof statisticsDriversQuerySchema
>;
export type StatisticsBestDaysQuery = z.infer<
  typeof statisticsBestDaysQuerySchema
>;
export type StatisticsAftermathQuery = z.infer<
  typeof statisticsAftermathQuerySchema
>;
export type StatisticsProgressQuery = z.infer<
  typeof statisticsProgressQuerySchema
>;
export type StatisticsGroup = z.infer<typeof statisticsGroupSchema>;
export type StatisticsDifference = z.infer<typeof statisticsDifferenceSchema>;
export type StatisticsHabitComparison = z.infer<
  typeof statisticsHabitComparisonSchema
>;
export type StatisticsDriversResponse = z.infer<
  typeof statisticsDriversResponseSchema
>;
export type StatisticsBestDayGroup = z.infer<
  typeof statisticsBestDayGroupSchema
>;
export type StatisticsBestDaySeries = z.infer<
  typeof statisticsBestDaySeriesSchema
>;
export type StatisticsBestDaysResponse = z.infer<
  typeof statisticsBestDaysResponseSchema
>;
export type StatisticsAftermathCell = z.infer<
  typeof statisticsAftermathCellSchema
>;
export type StatisticsAftermathRow = z.infer<
  typeof statisticsAftermathRowSchema
>;
export type StatisticsAftermathResponse = z.infer<
  typeof statisticsAftermathResponseSchema
>;
export type StatisticsProgressSeries = z.infer<
  typeof statisticsProgressSeriesSchema
>;
export type StatisticsProgressArea = z.infer<
  typeof statisticsProgressAreaSchema
>;
export type StatisticsProgressResponse = z.infer<
  typeof statisticsProgressResponseSchema
>;
