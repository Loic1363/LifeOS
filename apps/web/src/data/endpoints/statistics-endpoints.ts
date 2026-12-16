import {
  statisticsInsightsResponseSchema,
  statisticsStartResponseSchema,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
  type StatisticsStartInput,
  type StatisticsStartResponse,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

const INSIGHTS = "/statistics/insights";
const START = "/statistics/start";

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
