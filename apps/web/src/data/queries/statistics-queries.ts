import type {
  StatisticsInsightsResponse,
  StatisticsPeriodDays,
} from "@lifeos/contracts";
import { useQuery } from "@tanstack/react-query";
import { fetchStatisticsInsights } from "../endpoints/statistics-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useStatisticsInsights(
  days: StatisticsPeriodDays,
): ServerState<StatisticsInsightsResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsInsights(days),
    queryFn: () => fetchStatisticsInsights(days),
    placeholderData: (previous) => previous,
  });
}
