import { z } from "zod";
import { languageSchema } from "../settings/settings.js";
import { calendarDateSchema } from "../common/calendar.js";
import { GYM_VOLUME_WEEKS } from "../gym/gym.js";

export const INSIGHT_AREAS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "gym",
] as const;

export const INSIGHT_CHARTS = [
  "weight",
  "sleepScore",
  "sleepStages",
  "runningDistance",
  "steps",
  "restingHeartRate",
  "stress",
  "bodyBattery",
  "alcoholicDrinks",
  "alcoholFreeDays",
  "alcoholEnergy",
  "water",
  "coffee",
  "gymVolume",
] as const;

export const INSIGHT_TONES = ["good", "bad", "neutral"] as const;
export const INSIGHT_RULES = ["record", "streak", "week", "average"] as const;
export const INSIGHT_PERIOD_KINDS = ["day", "week"] as const;

export const INSIGHT_SENTENCE_MAX_LENGTH = 60;
export const FRENCH_INSIGHT_SENTENCE_MAX_LENGTH = 80;
export const INSIGHT_HISTORY_DAYS = 365;
export const INSIGHT_HISTORY_WEEKS = 52;
export const INSIGHT_AVERAGE_PERIODS = 30;
export const INSIGHT_NIGHT_SECONDS = {
  minimum: 10_800,
  maximum: 43_200,
  cap: 32_400,
} as const;

export const CHART_WINDOWS = {
  sleepNights: 30,
  stepsDays: 30,
  runningWeeks: 12,
  restingHeartRateDays: 90,
  stressDays: 30,
  drinksWeeks: 12,
  drinksDays: 30,
  gymVolumeWeeks: GYM_VOLUME_WEEKS,
} as const;

export const insightAreaSchema = z.enum(INSIGHT_AREAS);
export const insightChartSchema = z.enum(INSIGHT_CHARTS);
export const insightToneSchema = z.enum(INSIGHT_TONES);
export const insightRuleSchema = z.enum(INSIGHT_RULES);
export const insightPeriodKindSchema = z.enum(INSIGHT_PERIOD_KINDS);

export type InsightArea = z.infer<typeof insightAreaSchema>;
export type InsightChart = z.infer<typeof insightChartSchema>;

export const INSIGHT_CHARTS_BY_AREA: Readonly<
  Record<InsightArea, readonly InsightChart[]>
> = {
  body: ["weight"],
  sleep: ["sleepScore", "sleepStages"],
  activity: ["runningDistance", "steps"],
  heart: ["restingHeartRate", "stress", "bodyBattery"],
  drinks: [
    "alcoholicDrinks",
    "alcoholFreeDays",
    "alcoholEnergy",
    "water",
    "coffee",
  ],
  gym: ["gymVolume"],
};

export const insightsPathSchema = z.strictObject({
  area: insightAreaSchema,
});

export const insightsQuerySchema = z.strictObject({
  date: calendarDateSchema.optional(),
  language: languageSchema.optional(),
});

export const insightPartSchema = z.strictObject({
  text: z.string().min(1),
  figure: z.boolean(),
});

export const insightPeriodSchema = z.strictObject({
  kind: insightPeriodKindSchema,
  key: z.string().min(1),
});

export const insightSchema = z.strictObject({
  text: z.string().min(1).max(FRENCH_INSIGHT_SENTENCE_MAX_LENGTH),
  parts: z.array(insightPartSchema).min(1),
  tone: insightToneSchema,
  rule: insightRuleSchema,
  period: insightPeriodSchema,
});

export const chartInsightSchema = z.strictObject({
  chart: insightChartSchema,
  exerciseId: z.int().min(1).nullable(),
  insight: insightSchema.nullable(),
});

export const areaInsightsResponseSchema = z.strictObject({
  area: insightAreaSchema,
  date: calendarDateSchema,
  charts: z.array(chartInsightSchema),
});

export type InsightTone = z.infer<typeof insightToneSchema>;
export type InsightRule = z.infer<typeof insightRuleSchema>;
export type InsightPeriodKind = z.infer<typeof insightPeriodKindSchema>;
export type InsightsPath = z.infer<typeof insightsPathSchema>;
export type InsightsQuery = z.infer<typeof insightsQuerySchema>;
export type InsightPart = z.infer<typeof insightPartSchema>;
export type InsightPeriod = z.infer<typeof insightPeriodSchema>;
export type Insight = z.infer<typeof insightSchema>;
export type ChartInsight = z.infer<typeof chartInsightSchema>;
export type AreaInsightsResponse = z.infer<typeof areaInsightsResponseSchema>;
