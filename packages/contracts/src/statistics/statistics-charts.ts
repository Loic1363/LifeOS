import { z } from "zod";
import {
  STATISTICS_SERIES,
  type StatisticsSeriesKey,
  type StatisticsUnit,
  statisticsPeriodDaysSchema,
  statisticsSeriesKeySchema,
} from "./statistics-insights.js";

const recordIdSchema = z.int().min(1);

export const STATISTICS_CHART_TYPES = [
  "lines",
  "area",
  "bars",
  "stackedBars",
] as const;
export const STATISTICS_CHART_TITLE_MIN_LENGTH = 1;
export const STATISTICS_CHART_TITLE_MAX_LENGTH = 60;
export const STATISTICS_CHART_MOST_SERIES = 4;

export const STATISTICS_CHART_SERIES_COUNTS: Readonly<
  Record<
    (typeof STATISTICS_CHART_TYPES)[number],
    { readonly fewest: number; readonly most: number }
  >
> = {
  lines: { fewest: 1, most: 4 },
  area: { fewest: 1, most: 2 },
  bars: { fewest: 1, most: 4 },
  stackedBars: { fewest: 2, most: 4 },
};

export const STATISTICS_UNIT_OF_SERIES: Readonly<
  Record<StatisticsSeriesKey, StatisticsUnit>
> = {
  weight: "kilograms",
  sleepScore: "score",
  sleepDuration: "seconds",
  deepSleep: "seconds",
  lightSleep: "seconds",
  remSleep: "seconds",
  awakeTime: "seconds",
  steps: "steps",
  runningDistance: "metres",
  restingHeartRate: "beatsPerMinute",
  stress: "score",
  bodyBattery: "score",
  alcoholicDrinks: "drinks",
  coffee: "cups",
  water: "millilitres",
  outings: "outings",
  mood: "outOfFive",
  energy: "outOfFive",
  gymSets: "sets",
  englishTime: "seconds",
  pagesRead: "pages",
  newWords: "words",
};

export const STATISTICS_SERIES_FAR_FROM_ZERO: readonly StatisticsSeriesKey[] = [
  "weight",
  "restingHeartRate",
];

export const STATISTICS_STACKABLE_SERIES: readonly (readonly StatisticsSeriesKey[])[] =
  [
    ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
    ["sleepDuration", "awakeTime"],
  ];

export const statisticsChartTypeSchema = z.enum(STATISTICS_CHART_TYPES);

export const statisticsChartInputSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(STATISTICS_CHART_TITLE_MIN_LENGTH)
    .max(STATISTICS_CHART_TITLE_MAX_LENGTH),
  type: statisticsChartTypeSchema,
  series: z
    .array(z.enum(STATISTICS_SERIES, { error: "must be a known series" }))
    .min(1)
    .max(STATISTICS_CHART_MOST_SERIES),
  days: statisticsPeriodDaysSchema.nullable(),
});

export const statisticsChartSchema = z.strictObject({
  id: recordIdSchema,
  title: z.string().min(STATISTICS_CHART_TITLE_MIN_LENGTH),
  type: statisticsChartTypeSchema,
  series: z.array(statisticsSeriesKeySchema),
  days: statisticsPeriodDaysSchema.nullable(),
});

export const statisticsChartsResponseSchema = z.strictObject({
  charts: z.array(statisticsChartSchema),
});

export const statisticsChartOrderInputSchema = z.strictObject({
  chartIds: z.array(recordIdSchema),
});

export type StatisticsChartType = z.infer<typeof statisticsChartTypeSchema>;
export type StatisticsChartInput = z.infer<typeof statisticsChartInputSchema>;
export type StatisticsChart = z.infer<typeof statisticsChartSchema>;
export type StatisticsChartsResponse = z.infer<
  typeof statisticsChartsResponseSchema
>;
export type StatisticsChartOrderInput = z.infer<
  typeof statisticsChartOrderInputSchema
>;
