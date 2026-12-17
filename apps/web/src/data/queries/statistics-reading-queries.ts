import type {
  StatisticsAftermathResponse,
  StatisticsBestDayMeasure,
  StatisticsBestDaysResponse,
  StatisticsDriversResponse,
  StatisticsHabit,
  StatisticsProgressResponse,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useQuery } from "@tanstack/react-query";
import {
  fetchStatisticsAftermath,
  fetchStatisticsBestDays,
  fetchStatisticsDrivers,
  fetchStatisticsProgress,
} from "../endpoints/statistics-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useStatisticsDrivers(
  measure: StatisticsSeriesKey,
): ServerState<StatisticsDriversResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsDrivers(measure),
    queryFn: () => fetchStatisticsDrivers(measure),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsBestDays(
  measure: StatisticsBestDayMeasure,
): ServerState<StatisticsBestDaysResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsBestDays(measure),
    queryFn: () => fetchStatisticsBestDays(measure),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsAftermath(
  trigger: StatisticsHabit,
  outcomes: readonly StatisticsSeriesKey[],
): ServerState<StatisticsAftermathResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsAftermath(trigger, outcomes),
    queryFn: () => fetchStatisticsAftermath(trigger, outcomes),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsProgress(): ServerState<StatisticsProgressResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsProgress,
    queryFn: fetchStatisticsProgress,
  });
}
