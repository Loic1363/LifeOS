import {
  statisticsInsightsResponseSchema,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
} from "@lifeos/contracts";
import { requestJson } from "../http/request";

export function fetchStatisticsInsights(
  days: StatisticsPeriodDays,
): Promise<StatisticsInsightsResponse> {
  return requestJson(
    statisticsInsightsResponseSchema,
    `/statistics/insights?days=${String(days)}`,
  );
}
