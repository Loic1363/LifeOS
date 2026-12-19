import {
  STATISTICS_CHART_SERIES_COUNTS,
  type StatisticsChart,
  type StatisticsChartInput,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { misfitReason } from "./chart-rules-view";
import { seriesLabel } from "./series-catalogue";
import type { Wording } from "../../style";

export type ChartDraft = StatisticsChartInput;

export const NEW_CHART: ChartDraft = {
  title: "",
  type: "lines",
  series: [],
  days: null,
};

export interface ReadyMadeChart {
  readonly description: string;
  readonly chart: StatisticsChartInput;
}

const READY_MADE_CHARTS = [
  {
    key: "sleep",
    type: "stackedBars",
    series: ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
    days: 30,
  },
  { key: "weight", type: "lines", series: ["weight"], days: null },
] as const;

export function readyMadeCharts({
  messages,
}: Wording): readonly ReadyMadeChart[] {
  const texts = messages.statistics.myCharts.readyMadeCharts;
  return READY_MADE_CHARTS.map(({ key, type, series, days }) => ({
    description: texts[key].description,
    chart: { title: texts[key].title, type, series: [...series], days },
  }));
}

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
  wording: Wording,
): readonly ReadyMadeChart[] {
  const readyMade = readyMadeCharts(wording);
  const onlyReadyMade = charts.every((chart) =>
    readyMade.some((ready) => isSameChart(ready.chart, chart)),
  );
  return onlyReadyMade
    ? readyMade.filter(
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

function seriesNames(
  series: readonly StatisticsSeriesKey[],
  wording: Wording,
): string {
  return series.map((key) => seriesLabel(key, wording)).join(", ");
}

export function draftProblem(
  { title, type, series }: ChartDraft,
  wording: Wording,
): string | null {
  const words = wording.messages.statistics.editor;
  const { fewest } = STATISTICS_CHART_SERIES_COUNTS[type];
  const misfits = series.filter(
    (key) => misfitReason(type, key, series, wording) !== null,
  );
  if (misfits.length > 0) {
    return words.misfits(words.types[type], seriesNames(misfits, wording));
  }
  if (series.length < fewest) {
    return words.fewestSeries(fewest);
  }
  return title.trim() === "" ? words.titleMissing : null;
}
