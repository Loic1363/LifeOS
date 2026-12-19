import { z } from "zod";
import { calendarDateSchema } from "../common/calendar.js";
import { languageSchema } from "../settings/settings.js";

export const STATISTICS_PERIODS = [30, 90, 365] as const;
export const STATISTICS_SENTENCE_DAYS = 90;
export const STATISTICS_WEEKDAYS = 7;
export const STATISTICS_LINK_MINIMUM_DAYS = 21;
export const STATISTICS_LINK_MINIMUM_STRENGTH = 0.25;

export const STATISTICS_SERIES = [
  "weight",
  "sleepScore",
  "sleepDuration",
  "deepSleep",
  "lightSleep",
  "remSleep",
  "awakeTime",
  "steps",
  "runningDistance",
  "restingHeartRate",
  "stress",
  "bodyBattery",
  "alcoholicDrinks",
  "coffee",
  "water",
  "outings",
  "mood",
  "energy",
  "gymSets",
  "englishTime",
  "pagesRead",
  "newWords",
] as const;

export const STATISTICS_AREAS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "social",
  "neutral",
  "gym",
  "learning",
] as const;

export const STATISTICS_AREA_OF_SERIES: Readonly<
  Record<(typeof STATISTICS_SERIES)[number], (typeof STATISTICS_AREAS)[number]>
> = {
  weight: "body",
  sleepScore: "sleep",
  sleepDuration: "sleep",
  deepSleep: "sleep",
  lightSleep: "sleep",
  remSleep: "sleep",
  awakeTime: "sleep",
  steps: "activity",
  runningDistance: "activity",
  restingHeartRate: "heart",
  stress: "heart",
  bodyBattery: "heart",
  alcoholicDrinks: "drinks",
  coffee: "drinks",
  water: "drinks",
  outings: "social",
  mood: "neutral",
  energy: "neutral",
  gymSets: "gym",
  englishTime: "learning",
  pagesRead: "learning",
  newWords: "learning",
};

export const STATISTICS_UNITS = [
  "kilograms",
  "score",
  "seconds",
  "steps",
  "metres",
  "beatsPerMinute",
  "drinks",
  "cups",
  "millilitres",
  "outings",
  "outOfFive",
  "sets",
  "pages",
  "words",
] as const;

export const STATISTICS_LINK_DIRECTIONS = ["together", "opposite"] as const;
export const STATISTICS_LINK_STRENGTHS = ["light", "clear", "strong"] as const;
export const STATISTICS_LINK_DELAYS = [
  "sameDay",
  "followingDay",
  "nextDay",
  "nextNight",
  "oneDayLater",
] as const;
export const STATISTICS_READINESS_STATES = [
  "noData",
  "tooFewDays",
  "enough",
] as const;

export const statisticsSeriesKeySchema = z.enum(STATISTICS_SERIES);
export const statisticsAreaSchema = z.enum(STATISTICS_AREAS);
export const statisticsUnitSchema = z.enum(STATISTICS_UNITS);
export const statisticsLinkDirectionSchema = z.enum(STATISTICS_LINK_DIRECTIONS);
export const statisticsLinkStrengthSchema = z.enum(STATISTICS_LINK_STRENGTHS);
export const statisticsLinkDelaySchema = z.enum(STATISTICS_LINK_DELAYS);

export const statisticsPeriodDaysSchema = z.union(
  STATISTICS_PERIODS.map((days) => z.literal(days)),
);

export const statisticsInsightsQuerySchema = z.strictObject({
  days: z
    .enum(STATISTICS_PERIODS.map(String))
    .transform(Number)
    .pipe(statisticsPeriodDaysSchema)
    .optional(),
  language: languageSchema.optional(),
});

export const statisticsStartInputSchema = z.strictObject({
  date: calendarDateSchema.nullable(),
});

export const statisticsStartResponseSchema = z.strictObject({
  chosen: calendarDateSchema.nullable(),
  firstDay: calendarDateSchema.nullable(),
  from: calendarDateSchema,
});

const dailyValuesSchema = z.array(z.number().min(0).nullable());

export const statisticsWeekdaySchema = z.strictObject({
  average: z.number().min(0).nullable(),
  days: z.int().min(0),
});

export const statisticsSeriesSchema = z.strictObject({
  key: statisticsSeriesKeySchema,
  area: statisticsAreaSchema,
  unit: statisticsUnitSchema,
  values: dailyValuesSchema,
  averages: dailyValuesSchema.nullable(),
  weekdays: z.array(statisticsWeekdaySchema).length(STATISTICS_WEEKDAYS),
});

export const statisticsLinkSchema = z.strictObject({
  first: statisticsSeriesKeySchema,
  second: statisticsSeriesKeySchema,
  direction: statisticsLinkDirectionSchema,
  strength: statisticsLinkStrengthSchema,
  delay: statisticsLinkDelaySchema,
  days: z.int().min(STATISTICS_LINK_MINIMUM_DAYS),
  text: z.string().min(1),
  delayText: z.string().min(1),
});

export const statisticsReadinessSchema = z.strictObject({
  state: z.enum(STATISTICS_READINESS_STATES),
  pairedDays: z.int().min(0),
  daysNeeded: z.int().min(0),
});

export const statisticsSentencesSchema = z.strictObject({
  day: z.string().min(1).nullable(),
  week: z.string().min(1).nullable(),
  readiness: statisticsReadinessSchema,
});

export const statisticsInsightsResponseSchema = z.strictObject({
  asked: statisticsPeriodDaysSchema.nullable(),
  days: z.int().min(1),
  start: calendarDateSchema,
  from: calendarDateSchema,
  to: calendarDateSchema,
  series: z.array(statisticsSeriesSchema),
  links: z.array(statisticsLinkSchema),
  readiness: statisticsReadinessSchema,
  sentences: statisticsSentencesSchema,
});

export type StatisticsPeriodDays = z.infer<typeof statisticsPeriodDaysSchema>;
export type StatisticsSeriesKey = z.infer<typeof statisticsSeriesKeySchema>;
export type StatisticsArea = z.infer<typeof statisticsAreaSchema>;
export type StatisticsUnit = z.infer<typeof statisticsUnitSchema>;
export type StatisticsLinkDirection = z.infer<
  typeof statisticsLinkDirectionSchema
>;
export type StatisticsLinkStrength = z.infer<
  typeof statisticsLinkStrengthSchema
>;
export type StatisticsLinkDelay = z.infer<typeof statisticsLinkDelaySchema>;
export type StatisticsInsightsQuery = z.infer<
  typeof statisticsInsightsQuerySchema
>;
export type StatisticsStartInput = z.infer<typeof statisticsStartInputSchema>;
export type StatisticsStartResponse = z.infer<
  typeof statisticsStartResponseSchema
>;
export type StatisticsWeekday = z.infer<typeof statisticsWeekdaySchema>;
export type StatisticsSeries = z.infer<typeof statisticsSeriesSchema>;
export type StatisticsLink = z.infer<typeof statisticsLinkSchema>;
export type StatisticsReadiness = z.infer<typeof statisticsReadinessSchema>;
export type StatisticsSentences = z.infer<typeof statisticsSentencesSchema>;
export type StatisticsInsightsResponse = z.infer<
  typeof statisticsInsightsResponseSchema
>;
