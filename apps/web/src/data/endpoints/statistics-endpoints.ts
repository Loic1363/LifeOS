import {
  statisticsAftermathResponseSchema,
  statisticsBestDaysResponseSchema,
  statisticsChartSchema,
  statisticsChartsResponseSchema,
  statisticsDriversResponseSchema,
  statisticsInsightsResponseSchema,
  statisticsProgressResponseSchema,
  statisticsStartResponseSchema,
  type Language,
  type StatisticsAftermathResponse,
  type StatisticsBestDayMeasure,
  type StatisticsBestDaysResponse,
  type StatisticsChart,
  type StatisticsChartInput,
  type StatisticsChartsResponse,
  type StatisticsDriversResponse,
  type StatisticsHabit,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
  type StatisticsProgressResponse,
  type StatisticsSeriesKey,
  type StatisticsStartInput,
  type StatisticsStartResponse,
} from "@lifeos/contracts";
import {
  DELETE_REQUEST,
  jsonBody,
  requestJson,
  requestNothing,
} from "../http/request";

const INSIGHTS = "/statistics/insights";
const START = "/statistics/start";
const CHARTS = "/statistics/charts";
const DRIVERS = "/statistics/drivers";
const BEST_DAYS = "/statistics/best-days";
const AFTERMATH = "/statistics/aftermath";
const PROGRESS = "/statistics/progress";

export function fetchStatisticsInsights(
  asked: StatisticsPeriodDays | null,
  language: Language,
): Promise<StatisticsInsightsResponse> {
  return requestJson(
    statisticsInsightsResponseSchema,
    asked === null
      ? `${INSIGHTS}?language=${language}`
      : `${INSIGHTS}?days=${String(asked)}&language=${language}`,
  );
}

export function fetchStatisticsDrivers(
  measure: StatisticsSeriesKey,
  language: Language,
): Promise<StatisticsDriversResponse> {
  return requestJson(
    statisticsDriversResponseSchema,
    `${DRIVERS}?measure=${measure}&language=${language}`,
  );
}

export function fetchStatisticsBestDays(
  measure: StatisticsBestDayMeasure,
  language: Language,
): Promise<StatisticsBestDaysResponse> {
  return requestJson(
    statisticsBestDaysResponseSchema,
    `${BEST_DAYS}?measure=${measure}&language=${language}`,
  );
}

export function fetchStatisticsAftermath(
  trigger: StatisticsHabit,
  outcomes: readonly StatisticsSeriesKey[],
  language: Language,
): Promise<StatisticsAftermathResponse> {
  return requestJson(
    statisticsAftermathResponseSchema,
    `${AFTERMATH}?trigger=${trigger}&outcomes=${outcomes.join(",")}&language=${language}`,
  );
}

export function fetchStatisticsProgress(
  language: Language,
): Promise<StatisticsProgressResponse> {
  return requestJson(
    statisticsProgressResponseSchema,
    `${PROGRESS}?language=${language}`,
  );
}

export function fetchStatisticsStart(): Promise<StatisticsStartResponse> {
  return requestJson(statisticsStartResponseSchema, START);
}

export function putStatisticsStart(
  input: StatisticsStartInput,
): Promise<StatisticsStartResponse> {
  return requestJson(
    statisticsStartResponseSchema,
    START,
    jsonBody("PUT", input),
  );
}

export function fetchStatisticsCharts(): Promise<StatisticsChartsResponse> {
  return requestJson(statisticsChartsResponseSchema, CHARTS);
}

export function postStatisticsChart(
  input: StatisticsChartInput,
): Promise<StatisticsChart> {
  return requestJson(statisticsChartSchema, CHARTS, jsonBody("POST", input));
}

export function putStatisticsChart(
  id: number,
  input: StatisticsChartInput,
): Promise<StatisticsChart> {
  return requestJson(
    statisticsChartSchema,
    `${CHARTS}/${String(id)}`,
    jsonBody("PUT", input),
  );
}

export function deleteStatisticsChart(id: number): Promise<void> {
  return requestNothing(`${CHARTS}/${String(id)}`, DELETE_REQUEST);
}

export function putStatisticsChartOrder(
  chartIds: readonly number[],
): Promise<StatisticsChartsResponse> {
  return requestJson(
    statisticsChartsResponseSchema,
    `${CHARTS}/order`,
    jsonBody("PUT", { chartIds }),
  );
}
