import {
  statisticsChartSchema,
  statisticsChartsResponseSchema,
  statisticsInsightsResponseSchema,
  statisticsStartResponseSchema,
  type StatisticsChart,
  type StatisticsChartInput,
  type StatisticsChartsResponse,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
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

export function fetchStatisticsInsights(
  asked: StatisticsPeriodDays | null,
): Promise<StatisticsInsightsResponse> {
  return requestJson(
    statisticsInsightsResponseSchema,
    asked === null ? INSIGHTS : `${INSIGHTS}?days=${String(asked)}`,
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
