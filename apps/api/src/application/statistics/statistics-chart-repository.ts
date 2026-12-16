import type {
  ChartDetails,
  StatisticsChart,
} from "../../domain/statistics/statistics-chart.js";

export interface StatisticsChartRepository {
  list(): Promise<readonly StatisticsChart[]>;
  add(details: ChartDetails): Promise<StatisticsChart>;
  update(id: number, details: ChartDetails): Promise<StatisticsChart | null>;
  remove(id: number): Promise<boolean>;
  reorder(ids: readonly number[]): Promise<void>;
}

export const STATISTICS_CHART_REPOSITORY = Symbol("StatisticsChartRepository");
