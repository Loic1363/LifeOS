import {
  STATISTICS_PROGRESS_WINDOW_DAYS,
  type StatisticsAftermathResponse,
  type StatisticsAftermathRow,
  type StatisticsBestDaysResponse,
  type StatisticsDifference,
  type StatisticsDriversResponse,
  type StatisticsInsightsResponse,
  type StatisticsProgressResponse,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../../style";
import type { ProgressPlot, ProgressPoint, ProgressWindow } from "../../../ui";
import { toolsOf } from "../../../language";
import {
  aftermathCells,
  baselineText,
  bestDaysGroups,
  driversGroups,
  progressGroups,
  type ComparisonView,
} from "../readings-view";
import { seriesLabel } from "../series-catalogue";
import {
  countedSeries,
  lastClearDay,
  signedFigure,
} from "./insights-tab-summaries";
import { seriesColorOf } from "./series-colors";

export type RowState = "clear" | "uncertain" | "waiting";

export interface Dumbbell {
  readonly without: number;
  readonly with: number;
}

export interface ComparedRow {
  readonly key: string;
  readonly label: string;
  readonly color: string | null;
  readonly dumbbell: Dumbbell | null;
  readonly firstText: string;
  readonly secondText: string;
  readonly difference: string;
  readonly interval: string | null;
  readonly days: string;
  readonly state: RowState;
  readonly name: string;
}

interface Averages {
  readonly first: number | null;
  readonly second: number | null;
}

function stateOf(difference: StatisticsDifference | null): RowState {
  if (difference === null) {
    return "waiting";
  }
  return difference.clear ? "clear" : "uncertain";
}

function shownDifference(
  line: ComparisonView,
  difference: StatisticsDifference | null,
): string {
  return difference === null ? line.text : difference.text;
}

function spokenDifference(
  line: ComparisonView,
  difference: StatisticsDifference | null,
  wording: Wording,
): string {
  const shown = shownDifference(line, difference);
  return stateOf(difference) === "uncertain"
    ? wording.messages.studioInsights.drivers.uncertainDifference(shown)
    : shown;
}

function extentOf(values: readonly number[]): { low: number; high: number } {
  if (values.length === 0) {
    return { low: 0, high: 1 };
  }
  const low = Math.min(...values);
  const high = Math.max(...values);
  const room =
    high === low ? Math.max(1, Math.abs(high)) / 2 : (high - low) / 10;
  return { low: low - room, high: high + room };
}

export function habitRows(
  answer: StatisticsDriversResponse,
  wording: Wording,
): readonly ComparedRow[] {
  const words = wording.messages.studioInsights.drivers;
  const lines = driversGroups(answer, wording).flatMap(({ lines }) => lines);
  const averages: readonly Averages[] = answer.habits.map(
    ({ after, without }) => ({ first: after.average, second: without.average }),
  );
  const { low, high } = extentOf(
    averages.flatMap(({ first, second }) =>
      first === null || second === null ? [] : [first, second],
    ),
  );
  const placeOf = (value: number): number => (value - low) / (high - low);
  return lines.map((line, index) => {
    const { first, second } = averages[index] ?? { first: null, second: null };
    const habit = answer.habits[index];
    return {
      key: line.key,
      label: line.label,
      color: null,
      dumbbell:
        first === null || second === null
          ? null
          : { without: placeOf(second), with: placeOf(first) },
      firstText: line.first.average,
      secondText: line.second.average,
      difference: shownDifference(line, habit?.difference ?? null),
      interval: line.clear ? line.detail : null,
      days: line.first.days,
      state: stateOf(habit?.difference ?? null),
      name: words.row(
        line.label,
        line.first.average,
        line.second.average,
        spokenDifference(line, habit?.difference ?? null, wording),
      ),
    };
  });
}

function bestDayRow(
  line: ComparisonView,
  series: StatisticsBestDaysResponse["series"][number] | undefined,
  wording: Wording,
): ComparedRow {
  const words = wording.messages.studioInsights.drivers;
  const difference = series?.difference ?? null;
  return {
    key: line.key,
    label: line.label,
    color: series === undefined ? null : seriesColorOf(series.key),
    dumbbell: null,
    firstText: line.first.average,
    secondText: line.second.average,
    difference: shownDifference(line, difference),
    interval: line.clear ? line.detail : null,
    days: line.first.days,
    state: stateOf(difference),
    name: words.bestRow(
      line.label,
      line.first.average,
      line.second.average,
      spokenDifference(line, difference, wording),
    ),
  };
}

export interface BestDayGroupView {
  readonly key: string;
  readonly label: string | null;
  readonly rows: readonly ComparedRow[];
}

export function bestDayGroups(
  answer: StatisticsBestDaysResponse,
  wording: Wording,
): readonly BestDayGroupView[] {
  return bestDaysGroups(answer, wording).map(({ key, label, lines }) => ({
    key,
    label,
    rows: lines.map((line) =>
      bestDayRow(
        line,
        answer.series.find((series) => series.key === line.key),
        wording,
      ),
    ),
  }));
}

export interface AftermathBar {
  readonly key: string;
  readonly day: string;
  readonly value: number;
  readonly low: number | null;
  readonly high: number | null;
  readonly text: string;
  readonly clear: boolean;
  readonly name: string;
}

const SMALL_DIFFERENCE = 1;

function barFigure(
  difference: StatisticsDifference | null,
  outcome: StatisticsSeriesKey,
  wording: Wording,
): string {
  if (difference === null) {
    return "–";
  }
  const { value } = difference;
  if (Math.abs(value) >= SMALL_DIFFERENCE || value === 0) {
    return signedFigure(value, outcome, wording);
  }
  const words = wording.messages.studioInsights.values;
  const { figure } = toolsOf(wording.language);
  const rounded = Math.round(Math.abs(value) * 10) / 10;
  if (rounded === 0) {
    return figure(0);
  }
  return value < 0 ? words.fall(figure(rounded)) : words.rise(figure(rounded));
}

export interface AftermathColumn {
  readonly outcome: StatisticsSeriesKey;
  readonly label: string;
  readonly color: string;
  readonly together: boolean;
  readonly baseline: string;
  readonly bars: readonly AftermathBar[];
  readonly reach: number;
  readonly clearUntil: string;
}

export function aftermathColumn(
  row: StatisticsAftermathRow,
  trigger: string,
  wording: Wording,
): AftermathColumn {
  const words = wording.messages.studioInsights.aftermath;
  const views = aftermathCells(row, wording);
  const bars = row.cells.map((cell, day): AftermathBar => {
    const view = views[day];
    const difference = cell.difference;
    return {
      key: cell.momentText,
      day: words.days[day] ?? "",
      value: difference?.value ?? 0,
      low: difference?.low ?? null,
      high: difference?.high ?? null,
      text: barFigure(difference, row.outcome, wording),
      clear: difference?.clear === true,
      name: words.bar(
        view?.moment ?? "",
        view?.text ?? "",
        difference?.clear === true,
      ),
    };
  });
  const reach = Math.max(
    0,
    ...bars.flatMap(({ value, low, high }) =>
      [value, low ?? 0, high ?? 0].map(Math.abs),
    ),
  );
  const last = lastClearDay([row]);
  const lastCell = last === null ? undefined : row.cells[last];
  return {
    outcome: row.outcome,
    label: seriesLabel(row.outcome, wording),
    color: seriesColorOf(row.outcome),
    together: row.measuredTogether,
    baseline: row.measuredTogether
      ? wording.messages.statistics.aftermath.measuredTogether(trigger)
      : baselineText(row, wording),
    bars,
    reach,
    clearUntil:
      lastCell === undefined
        ? words.clearNowhere
        : words.clearUntil(lastCell.momentText),
  };
}

export function aftermathColumns(
  answer: StatisticsAftermathResponse,
  outcomes: readonly StatisticsSeriesKey[],
  wording: Wording,
): readonly (AftermathColumn | null)[] {
  const trigger = wording.messages.statistics.habits[answer.trigger];
  return outcomes.map((outcome) => {
    const row = answer.rows.find((each) => each.outcome === outcome);
    return row === undefined ? null : aftermathColumn(row, trigger, wording);
  });
}

export const WEEK_AVERAGE_DAYS = 7;

export const WEEK_AVERAGE_LEAST_DAYS = 4;

export type DailyValues = readonly (number | null)[];

export function weekAveragesOf(values: DailyValues): DailyValues {
  return values.map((_, index) => {
    const present = values
      .slice(Math.max(0, index + 1 - WEEK_AVERAGE_DAYS), index + 1)
      .filter((value): value is number => value !== null);
    return present.length < WEEK_AVERAGE_LEAST_DAYS
      ? null
      : present.reduce((sum, value) => sum + value, 0) / present.length;
  });
}

function runsOf(
  averages: DailyValues,
  acrossOf: (day: number) => number,
  upOf: (value: number) => number,
): readonly (readonly ProgressPoint[])[] {
  const runs: ProgressPoint[][] = [];
  let run: ProgressPoint[] = [];
  averages.forEach((average, day) => {
    if (average === null) {
      if (run.length > 0) {
        runs.push(run);
      }
      run = [];
      return;
    }
    run.push({ across: acrossOf(day), up: upOf(average) });
  });
  if (run.length > 0) {
    runs.push(run);
  }
  return runs;
}

export interface WindowAverage {
  readonly average: number | null;
  readonly text: string;
}

export function progressPlotOf(
  values: DailyValues,
  first: WindowAverage,
  last: WindowAverage,
  windowDays: number = STATISTICS_PROGRESS_WINDOW_DAYS,
): ProgressPlot | null {
  const days = values.length;
  const averages = weekAveragesOf(values);
  const levels = [...averages, first.average, last.average].filter(
    (value): value is number => value !== null,
  );
  if (days === 0 || levels.length === 0) {
    return null;
  }
  const { low, high } = extentOf(levels);
  const acrossOf = (day: number): number =>
    days === 1 ? 1 / 2 : day / (days - 1);
  const upOf = (value: number): number => (value - low) / (high - low);
  const windowOf = (
    from: number,
    to: number,
    { average, text }: WindowAverage,
  ): ProgressWindow => {
    return {
      from: acrossOf(from),
      to: acrossOf(to),
      level: average === null ? null : upOf(average),
      text,
    };
  };
  const shown = Math.min(windowDays, days);
  return {
    runs: runsOf(averages, acrossOf, upOf),
    first: windowOf(0, shown - 1, first),
    last: windowOf(days - shown, days - 1, last),
  };
}

export type DailyOfSeries = (key: StatisticsSeriesKey) => DailyValues | null;

export function progressDailyOf(
  insights: Pick<StatisticsInsightsResponse, "from" | "to" | "series">,
  answer: Pick<StatisticsProgressResponse, "start" | "to">,
): DailyOfSeries | null {
  if (insights.from !== answer.start || insights.to !== answer.to) {
    return null;
  }
  return (key) =>
    insights.series.find((series) => series.key === key)?.values ?? null;
}

export interface ProgressTile {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly plot: ProgressPlot | null;
  readonly better: boolean;
  readonly verdict: string;
  readonly name: string;
}

export interface ProgressView {
  readonly better: number;
  readonly total: number;
  readonly headline: string;
  readonly tiles: readonly ProgressTile[];
  readonly waiting: string | null;
}

export function progressView(
  answer: StatisticsProgressResponse,
  wording: Wording,
  dailyOf: DailyOfSeries | null = null,
): ProgressView {
  const words = wording.messages.studioInsights.progress;
  const counted = countedSeries(answer);
  const better = counted.filter(({ verdict }) => verdict === "better").length;
  const lines = progressGroups(answer, wording).flatMap(({ lines }) => lines);
  const series = answer.areas.flatMap((area) => area.series);
  const paired = lines.flatMap((line, index) => {
    const each = series[index];
    return each === undefined ? [] : [{ line, each }];
  });
  const waiting = paired
    .filter(({ each }) => each.verdict === "tooFewDays")
    .map(({ line }) => line.label);
  return {
    better,
    total: counted.length,
    headline: words.headline(counted.length, STATISTICS_PROGRESS_WINDOW_DAYS),
    tiles: paired
      .filter(({ each }) => each.verdict !== "tooFewDays")
      .map(({ line, each }) => {
        const verdict = line.verdictLabel ?? line.text;
        const values = dailyOf === null ? null : dailyOf(each.key);
        return {
          key: each.key,
          label: line.label,
          color: seriesColorOf(each.key),
          plot:
            values === null
              ? null
              : progressPlotOf(
                  values,
                  { average: each.first.average, text: line.first.average },
                  { average: each.last.average, text: line.second.average },
                ),
          better: each.verdict === "better",
          verdict,
          name: words.curve(
            line.label,
            line.first.average,
            line.second.average,
            verdict,
          ),
        };
      }),
    waiting: waiting.length === 0 ? null : words.notEnoughDays(waiting),
  };
}
