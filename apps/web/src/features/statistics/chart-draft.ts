import {
  STATISTICS_CHART_SERIES_COUNTS,
  type StatisticsChart,
  type StatisticsChartInput,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { TYPE_LABELS, misfitReason } from "./chart-rules-view";
import { SERIES_LABELS } from "./series-catalogue";

export type ChartDraft = StatisticsChartInput;

export const NEW_CHART: ChartDraft = {
  title: "",
  type: "lines",
  series: [],
  days: null,
};

export const TITLE_MISSING = "Give the chart a title.";

export interface ReadyMadeChart {
  readonly description: string;
  readonly chart: StatisticsChartInput;
}

export const READY_MADE_CHARTS: readonly ReadyMadeChart[] = [
  {
    description:
      "One bar per night with deep, light and REM sleep and the time awake, over 30 days.",
    chart: {
      title: "Sleep",
      type: "stackedBars",
      series: ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
      days: 30,
    },
  },
  {
    description: "A line since your start date.",
    chart: { title: "Weight", type: "lines", series: ["weight"], days: null },
  },
];

function isSameChart(
  first: StatisticsChartInput,
  second: StatisticsChartInput,
): boolean {
  return (
    first.type === second.type && first.series.join() === second.series.join()
  );
}

export function offeredCharts(
  charts: readonly StatisticsChartInput[],
): readonly ReadyMadeChart[] {
  const onlyReadyMade = charts.every((chart) =>
    READY_MADE_CHARTS.some((ready) => isSameChart(ready.chart, chart)),
  );
  return onlyReadyMade
    ? READY_MADE_CHARTS.filter(
        (ready) => !charts.some((chart) => isSameChart(ready.chart, chart)),
      )
    : [];
}

export function draftOf({
  title,
  type,
  series,
  days,
}: StatisticsChart): ChartDraft {
  return { title, type, series, days };
}

function seriesNames(series: readonly StatisticsSeriesKey[]): string {
  return series.map((key) => SERIES_LABELS[key]).join(", ");
}

export function draftProblem({
  title,
  type,
  series,
}: ChartDraft): string | null {
  const { fewest } = STATISTICS_CHART_SERIES_COUNTS[type];
  const misfits = series.filter(
    (key) => misfitReason(type, key, series) !== null,
  );
  if (misfits.length > 0) {
    return `${TYPE_LABELS[type]} can't show ${seriesNames(misfits)} here. Untick or change the type.`;
  }
  if (series.length < fewest) {
    return fewest === 1
      ? "Choose at least 1 series."
      : `Choose at least ${String(fewest)} series.`;
  }
  return title.trim() === "" ? TITLE_MISSING : null;
}
