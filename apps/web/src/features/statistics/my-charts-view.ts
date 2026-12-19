import {
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsChart,
  type StatisticsInsightsResponse,
  type StatisticsSeriesKey,
  type StatisticsUnit,
} from "@lifeos/contracts";
import { addDays } from "../../data";
import type { Wording } from "../../style";
import {
  LINE_PATTERNS,
  SERIES_STRENGTHS,
  withEveryPart,
  type ChartedSeries,
  type SlotStep,
} from "../../ui";
import { sharesOneUnit } from "./chart-rules-view";
import { chartPeriodText, type AskedPeriod } from "./insights-period";
import {
  SHORTEST_PERIOD,
  chartSummary,
  chosenViews,
  daysOf,
} from "./insights-view";

export type ChartAnswer = Pick<
  StatisticsInsightsResponse,
  "asked" | "days" | "from" | "to" | "start" | "series"
>;

export type SeriesLook = Pick<ChartedSeries, "area" | "pattern" | "strength">;

export interface MyChartView {
  readonly series: readonly (ChartedSeries & { readonly range: string })[];
  readonly days: readonly Date[];
  readonly sharesScale: boolean;
  readonly period: string;
  readonly summary: string;
  readonly emptyMessage: string;
  readonly totalLabel: string;
  readonly noteAt: (step: SlotStep) => string;
}

const TICK_UNITS: Readonly<Partial<Record<StatisticsUnit, number>>> = {
  seconds: 3600,
  metres: 1000,
  millilitres: 1000,
};

const HIGHEST_POSSIBLE: Readonly<Partial<Record<StatisticsUnit, number>>> = {
  score: 100,
  outOfFive: 5,
};

export function seriesLooks(
  series: readonly StatisticsSeriesKey[],
): readonly SeriesLook[] {
  return series.map((key, index) => {
    const area = STATISTICS_AREA_OF_SERIES[key];
    const earlier = series
      .slice(0, index)
      .filter((each) => STATISTICS_AREA_OF_SERIES[each] === area).length;
    return {
      area,
      pattern: LINE_PATTERNS[earlier] ?? "solid",
      strength: SERIES_STRENGTHS[earlier] ?? "first",
    };
  });
}

export function cutToPeriod(
  answer: ChartAnswer,
  asked: AskedPeriod,
): ChartAnswer {
  const days = Math.min(asked ?? answer.days, answer.days);
  return {
    asked,
    days,
    start: answer.start,
    from: addDays(answer.to, 1 - days),
    to: answer.to,
    series: answer.series.map((series) => ({
      ...series,
      values: series.values.slice(-days),
      averages:
        days <= SHORTEST_PERIOD
          ? null
          : (series.averages?.slice(-days) ?? null),
    })),
  };
}

function isDrawnAsBars({ type }: Pick<StatisticsChart, "type">): boolean {
  return type === "bars" || type === "stackedBars";
}

function incompleteNights(series: readonly ChartedSeries[]): number {
  const complete = withEveryPart(series);
  const days = series[0]?.values.length ?? 0;
  return Array.from({ length: days }, (_, day) => day).filter(
    (day) =>
      series.some(({ values }) => (values[day] ?? null) !== null) &&
      (complete[0]?.[day] ?? null) === null,
  ).length;
}

function barsNote(
  step: SlotStep,
  nightsLeftOut: number,
  wording: Wording,
): string {
  const words = wording.messages.statistics.myCharts;
  if (nightsLeftOut > 0) {
    return `${words.barNotes[step]} ${words.leftOut(nightsLeftOut)}`;
  }
  return step === "day"
    ? words.barNotes.day
    : `${words.barNotes[step]} ${words.dailyLegend}`;
}

export function myChartView(
  chart: Pick<StatisticsChart, "title" | "type" | "series" | "days">,
  whole: ChartAnswer,
  wording: Wording,
): MyChartView {
  const { formatShortStatistic } = wording.formats;
  const words = wording.messages.statistics.myCharts;
  const board = wording.messages.statistics.board;
  const answer = cutToPeriod(whole, chart.days);
  const bars = isDrawnAsBars(chart);
  const shown = bars
    ? {
        ...answer,
        series: answer.series.map((each) => ({ ...each, averages: null })),
      }
    : answer;
  const looks = seriesLooks(chart.series);
  const series = chosenViews(shown, chart.series, wording).map(
    (view, index) => {
      const unit = STATISTICS_UNIT_OF_SERIES[view.key];
      return {
        ...view,
        strength: looks[index]?.strength ?? ("first" as const),
        tickUnit: TICK_UNITS[unit] ?? 1,
        highestPossible: HIGHEST_POSSIBLE[unit] ?? null,
        formatTick: (value: number) => formatShortStatistic(value, unit),
      };
    },
  );
  const sharesScale = sharesOneUnit(chart.series);
  const stacked = chart.type === "stackedBars";
  const nightsLeftOut = stacked ? incompleteNights(series) : 0;
  const lineNote = [
    series.some(({ averages }) => averages !== null)
      ? words.averagedNote
      : board.dailyNote,
    ...(sharesScale ? [] : [words.ownScaleNote]),
  ].join(" ");
  return {
    series,
    days: daysOf(answer),
    sharesScale,
    period: chartPeriodText(answer, wording),
    summary: chartSummary(series, answer, wording),
    emptyMessage:
      nightsLeftOut > 0 ? words.noCompleteNight : board.noValueInPeriod,
    totalLabel: chart.series.includes("awakeTime")
      ? words.totalWithTimeAwake
      : words.total,
    noteAt: (step) =>
      bars ? barsNote(step, nightsLeftOut, wording) : lineNote,
  };
}

export function movedIds(
  charts: readonly Pick<StatisticsChart, "id">[],
  id: number,
  by: -1 | 1,
): readonly number[] {
  const ids = charts.map((chart) => chart.id);
  const from = ids.indexOf(id);
  const other = ids[from + by];
  return from < 0 || other === undefined
    ? ids
    : ids.map((each, index) => {
        if (index === from) {
          return other;
        }
        return index === from + by ? id : each;
      });
}
