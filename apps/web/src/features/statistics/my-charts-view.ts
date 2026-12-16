import {
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsChart,
  type StatisticsInsightsResponse,
  type StatisticsSeriesKey,
  type StatisticsUnit,
} from "@lifeos/contracts";
import { addDays } from "../../data";
import { formatShortStatistic } from "../../style";
import {
  LINE_PATTERNS,
  SERIES_STRENGTHS,
  withEveryPart,
  type ChartedSeries,
  type SlotStep,
} from "../../ui";
import { DAILY_NOTE, NO_VALUE_IN_PERIOD } from "./all-series-view";
import { sharesOneUnit } from "./chart-rules-view";
import { chartPeriodText, type AskedPeriod } from "./insights-period";
import {
  SHORTEST_PERIOD,
  chartSummary,
  chosenViews,
  daysOf,
} from "./insights-view";

export const NEW_CHART_LABEL = "New chart";
export const MY_CHARTS_LINE = "Each chart keeps its own period.";
export const EMPTY_TITLE = "No chart yet";
export const EMPTY_INVITATION =
  "Choose your series once and find the chart here every time. Start with one of these, or make your own.";
export const OFFERED_TITLE = "Ready-made charts";
export const NO_COMPLETE_DAY = "No night with every value in this period";
export const TOTAL = "Total";
export const TOTAL_WITH_TIME_AWAKE = "Total, awake included";
export const SAVE_FAILED = "The chart was not saved. Try again.";

const CHART_AVERAGED_NOTE = "7-day averages: a gap means fewer than 4 values.";
const CHART_OWN_SCALE_NOTE = "Each line has its own scale.";
const DAILY_LEGEND = " The legend gives the daily values.";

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

const STEP_NOTES: Readonly<Record<SlotStep, string>> = {
  day: "One bar per day: a day without a value has no bar.",
  week: "One bar per week: the daily average.",
  month: "One bar per month: the daily average.",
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

function incompleteText(nights: number): string {
  if (nights === 0) {
    return "";
  }
  return nights === 1
    ? " 1 night with a missing value is left out."
    : ` ${String(nights)} nights with a missing value are left out.`;
}

export function myChartView(
  chart: Pick<StatisticsChart, "title" | "type" | "series" | "days">,
  whole: ChartAnswer,
): MyChartView {
  const answer = cutToPeriod(whole, chart.days);
  const bars = isDrawnAsBars(chart);
  const shown = bars
    ? {
        ...answer,
        series: answer.series.map((each) => ({ ...each, averages: null })),
      }
    : answer;
  const looks = seriesLooks(chart.series);
  const series = chosenViews(shown, chart.series).map((view, index) => {
    const unit = STATISTICS_UNIT_OF_SERIES[view.key];
    return {
      ...view,
      strength: looks[index]?.strength ?? ("first" as const),
      tickUnit: TICK_UNITS[unit] ?? 1,
      highestPossible: HIGHEST_POSSIBLE[unit] ?? null,
      formatTick: (value: number) => formatShortStatistic(value, unit),
    };
  });
  const sharesScale = sharesOneUnit(chart.series);
  const stacked = chart.type === "stackedBars";
  const leftOut = stacked ? incompleteText(incompleteNights(series)) : "";
  const lineNote = [
    series.some(({ averages }) => averages !== null)
      ? CHART_AVERAGED_NOTE
      : DAILY_NOTE,
    ...(sharesScale ? [] : [CHART_OWN_SCALE_NOTE]),
  ].join(" ");
  return {
    series,
    days: daysOf(answer),
    sharesScale,
    period: chartPeriodText(answer),
    summary: chartSummary(series, answer),
    emptyMessage:
      stacked && leftOut !== "" ? NO_COMPLETE_DAY : NO_VALUE_IN_PERIOD,
    totalLabel: chart.series.includes("awakeTime")
      ? TOTAL_WITH_TIME_AWAKE
      : TOTAL,
    noteAt: (step) =>
      bars
        ? `${STEP_NOTES[step]}${leftOut}${step === "day" || leftOut !== "" ? "" : DAILY_LEGEND}`
        : lineNote,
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

export function placeText(
  title: string,
  position: number,
  count: number,
): string {
  return `${title}, chart ${String(position)} of ${String(count)}.`;
}

export function moveFailed(title: string): string {
  return `“${title}” was not moved. Try again.`;
}

export function deleteFailed(title: string): string {
  return `“${title}” was not deleted. Try again.`;
}

export function addFailed(title: string): string {
  return `“${title}” was not added. Try again.`;
}
