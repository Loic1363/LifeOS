import type {
  CalendarDateText,
  Language,
  StatisticsInsightsResponse,
  StatisticsPeriodDays,
  StatisticsStartResponse,
} from "@lifeos/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  fetchStatisticsInsights,
  fetchStatisticsStart,
  putStatisticsStart,
} from "../endpoints/statistics-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useStatisticsInsights(
  asked: StatisticsPeriodDays | null,
  language: Language,
): ServerState<StatisticsInsightsResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsInsights(asked, language),
    queryFn: () => fetchStatisticsInsights(asked, language),
    placeholderData: (previous) => previous,
  });
}

export function useStatisticsStart(): ServerState<StatisticsStartResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsStart,
    queryFn: fetchStatisticsStart,
  });
}

export type SaveStatisticsStart = (
  date: CalendarDateText | null,
) => Promise<StatisticsStartResponse>;

export function useSaveStatisticsStart(): SaveStatisticsStart {
  const client = useQueryClient();
  return useCallback(
    async (date) => {
      const saved = await putStatisticsStart({ date });
      client.setQueryData(queryKeys.statisticsStart, saved);
      void client.invalidateQueries({
        queryKey: queryKeys.allStatisticsInsights,
      });
      return saved;
    },
    [client],
  );
}
