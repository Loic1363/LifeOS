import type {
  StatisticsChart,
  StatisticsChartInput,
  StatisticsChartsResponse,
} from "@lifeos/contracts";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  deleteStatisticsChart,
  fetchStatisticsCharts,
  postStatisticsChart,
  putStatisticsChart,
  putStatisticsChartOrder,
} from "../endpoints/statistics-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export interface StatisticsChartActions {
  readonly add: (input: StatisticsChartInput) => Promise<StatisticsChart>;
  readonly change: (
    id: number,
    input: StatisticsChartInput,
  ) => Promise<StatisticsChart>;
  readonly remove: (id: number) => Promise<void>;
  readonly reorder: (chartIds: readonly number[]) => Promise<void>;
}

export function useStatisticsCharts(): ServerState<StatisticsChartsResponse> {
  return useQuery({
    queryKey: queryKeys.statisticsCharts,
    queryFn: fetchStatisticsCharts,
  });
}

function chartActions(client: QueryClient): StatisticsChartActions {
  const keep = (
    update: (charts: readonly StatisticsChart[]) => readonly StatisticsChart[],
  ): void => {
    client.setQueryData<StatisticsChartsResponse>(
      queryKeys.statisticsCharts,
      (known) =>
        known === undefined ? known : { charts: [...update(known.charts)] },
    );
  };
  return {
    add: async (input) => {
      const added = await postStatisticsChart(input);
      keep((charts) => [...charts, added]);
      return added;
    },
    change: async (id, input) => {
      const changed = await putStatisticsChart(id, input);
      keep((charts) =>
        charts.map((chart) => (chart.id === id ? changed : chart)),
      );
      return changed;
    },
    remove: async (id) => {
      await deleteStatisticsChart(id);
      keep((charts) => charts.filter((chart) => chart.id !== id));
    },
    reorder: async (chartIds) => {
      const { charts } = await putStatisticsChartOrder(chartIds);
      keep(() => charts);
    },
  };
}

export function useStatisticsChartActions(): StatisticsChartActions {
  const client = useQueryClient();
  return useMemo(() => chartActions(client), [client]);
}
