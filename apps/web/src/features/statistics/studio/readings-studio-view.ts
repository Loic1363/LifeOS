import {
  STATISTICS_PROGRESS_WINDOW_DAYS,
  type StatisticsAftermathResponse,
  type StatisticsAftermathRow,
  type StatisticsBestDaysResponse,
  type StatisticsDifference,
  type StatisticsDriversResponse,
  type StatisticsProgressResponse,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../../style";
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
  const figure = toolsOf(wording.language).figure(
    Math.round(Math.abs(value) * 10) / 10,
  );
  return value < 0 ? words.fall(figure) : words.rise(figure);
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

export interface ProgressTile {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly firstText: string;
  readonly lastText: string;
  readonly rises: boolean | null;
  readonly better: boolean;
  readonly verdict: string;
  readonly name: string;
}

export interface ProgressView {
  readonly better: number;
  readonly total: number;
  readonly headline: string;
  readonly tiles: readonly ProgressTile[];
}

export function progressView(
  answer: StatisticsProgressResponse,
  wording: Wording,
): ProgressView {
  const words = wording.messages.studioInsights.progress;
  const counted = countedSeries(answer);
  const better = counted.filter(({ verdict }) => verdict === "better").length;
  const lines = progressGroups(answer, wording).flatMap(({ lines }) => lines);
  const series = answer.areas.flatMap((area) => area.series);
  return {
    better,
    total: counted.length,
    headline: words.headline(counted.length, STATISTICS_PROGRESS_WINDOW_DAYS),
    tiles: lines.flatMap((line, index) => {
      const each = series[index];
      if (each === undefined) {
        return [];
      }
      const first = each.first.average;
      const last = each.last.average;
      const verdict =
        each.verdict === "tooFewDays"
          ? words.tooFew
          : (line.verdictLabel ?? line.text);
      return [
        {
          key: each.key,
          label: line.label,
          color: seriesColorOf(each.key),
          firstText: line.first.average,
          lastText: line.second.average,
          rises: first === null || last === null ? null : last >= first,
          better: each.verdict === "better",
          verdict,
          name: words.curve(
            line.label,
            line.first.average,
            line.second.average,
            verdict,
          ),
        },
      ];
    }),
  };
}
