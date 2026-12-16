import {
  type StatisticsChart as StatisticsChartResponse,
  type StatisticsChartInput,
  type StatisticsChartsResponse,
  statisticsChartSchema,
  statisticsChartsResponseSchema,
} from "@lifeos/contracts";
import type {
  ChartDraft,
  StatisticsChart,
} from "../../domain/statistics/statistics-chart.js";

export function toChartDraft({
  title,
  type,
  series,
  days,
}: StatisticsChartInput): ChartDraft {
  return { title, type, series, period: days };
}

function shown({ id, title, type, series, period }: StatisticsChart) {
  return { id, title, type, series: [...series], days: period };
}

export function toChartResponse(
  chart: StatisticsChart,
): StatisticsChartResponse {
  return statisticsChartSchema.parse(shown(chart));
}

export function toChartsResponse(
  charts: readonly StatisticsChart[],
): StatisticsChartsResponse {
  return statisticsChartsResponseSchema.parse({ charts: charts.map(shown) });
}
