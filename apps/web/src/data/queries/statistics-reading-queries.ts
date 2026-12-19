import type {
  Language,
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
  language: Language,
): ServerState<StatisticsDriversResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsDrivers(measure, language),
    queryFn: () => fetchStatisticsDrivers(measure, language),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsBestDays(
  measure: StatisticsBestDayMeasure,
  language: Language,
): ServerState<StatisticsBestDaysResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsBestDays(measure, language),
    queryFn: () => fetchStatisticsBestDays(measure, language),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsAftermath(
  trigger: StatisticsHabit,
  outcomes: readonly StatisticsSeriesKey[],
  language: Language,
): ServerState<StatisticsAftermathResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsAftermath(trigger, outcomes, language),
    queryFn: () => fetchStatisticsAftermath(trigger, outcomes, language),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsProgress(
  language: Language,
): ServerState<StatisticsProgressResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsProgress(language),
    queryFn: () => fetchStatisticsProgress(language),
  });
}
