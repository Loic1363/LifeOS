import type { Goals } from "../goals/goals.js";
import { shortDate } from "../insights/insight-when.js";
import { betterSide } from "./better-direction.js";
import { type DailySeries, presentValues } from "./daily-values.js";
import {
  differenceTexts,
  listed,
  sideOfDifference,
} from "./difference-wording.js";
import {
  type Difference,
  type GroupComparison,
  compareGroups,
  sizeAgainst,
  usualSpread,
} from "./group-comparison.js";
import { type ReadinessState, hasAnyValue } from "./series-links.js";
import type { SeriesSide } from "./series-wording.js";
import {
  STATISTIC_AREAS,
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  type StatisticArea,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  MOST_NAMED_DIFFERENCES,
  PROGRESS_MINIMUM_DAYS,
  PROGRESS_WINDOW_DAYS,
} from "./statistics-thresholds.js";

export const VERDICTS = [
  "better",
  "worse",
  "changed",
  "unchanged",
  "uncertain",
  "tooFewDays",
] as const;

export type Verdict = (typeof VERDICTS)[number];

export interface SeriesProgress extends GroupComparison {
  readonly key: StatisticSeriesKey;
  readonly size: number;
  readonly verdict: Verdict;
}

export interface AreaProgress {
  readonly area: StatisticArea;
  readonly series: readonly SeriesProgress[];
}

export interface Progress {
  readonly state: ReadinessState;
  readonly daysRemaining: number;
  readonly sentence: string;
  readonly areas: readonly AreaProgress[];
}

export function verdictOf(
  difference: Difference | null,
  better: SeriesSide | null,
): Verdict {
  if (difference === null) {
    return "tooFewDays";
  }
  const { value, low, high, clear } = difference;
  if (low === 0 && high === 0) {
    return "unchanged";
  }
  if (!clear) {
    return "uncertain";
  }
  if (better === null) {
    return "changed";
  }
  return value > 0 === (better === "high") ? "better" : "worse";
}

function progressOfSeries(
  key: StatisticSeriesKey,
  series: DailySeries,
  goals: Goals,
): SeriesProgress {
  const values = series[key];
  const { one, other, difference } = compareGroups(
    presentValues(values.slice(-PROGRESS_WINDOW_DAYS)),
    presentValues(values.slice(0, PROGRESS_WINDOW_DAYS)),
    PROGRESS_MINIMUM_DAYS,
  );
  return {
    key,
    one,
    other,
    difference,
    size: sizeAgainst(difference, usualSpread(values)),
    verdict: verdictOf(difference, betterSide(key, goals, other.average)),
  };
}

function inOrderOfVerdict(left: SeriesProgress, right: SeriesProgress): number {
  return (
    VERDICTS.indexOf(left.verdict) - VERDICTS.indexOf(right.verdict) ||
    right.size - left.size
  );
}

function groupedByArea(
  lines: readonly SeriesProgress[],
): readonly AreaProgress[] {
  const ordered = [...lines].sort(inOrderOfVerdict);
  const bestOf = ({ series }: AreaProgress): number =>
    Math.max(
      0,
      ...series.map(({ verdict, size }) => (verdict === "better" ? size : 0)),
    );
  return STATISTIC_AREAS.map((area) => ({
    area,
    series: ordered.filter(({ key }) => STATISTIC_SERIES[key].area === area),
  })).sort((left, right) => bestOf(right) - bestOf(left));
}

export function tooEarlyForProgress(daysRemaining: number): string {
  return `Progress compares your first ${String(PROGRESS_WINDOW_DAYS)} days with your last ${String(PROGRESS_WINDOW_DAYS)} days: ${String(daysRemaining)} more ${daysRemaining === 1 ? "day" : "days"} before it can compare.`;
}

function progressSentence(
  { from, to }: StatisticsPeriod,
  lines: readonly SeriesProgress[],
): string {
  const year = from.year === to.year ? "" : ` ${String(from.year)}`;
  const since = `since ${shortDate(from)}${year}`;
  const clearest = [...lines]
    .sort(inOrderOfVerdict)
    .filter(({ verdict }) => verdict === "better")
    .slice(0, MOST_NAMED_DIFFERENCES)
    .map(({ key, difference }) =>
      difference === null
        ? ""
        : `${sideOfDifference(key, difference)} (${differenceTexts(key, difference).text})`,
    );
  return clearest.length === 0
    ? `Nothing is clearly better ${since}.`
    : `Better ${since}: ${listed(clearest)}.`;
}

export function progressOf(
  period: StatisticsPeriod,
  series: DailySeries,
  goals: Goals,
): Progress {
  const daysSinceStart = period.days - 1;
  const daysRemaining = Math.max(0, 2 * PROGRESS_WINDOW_DAYS - daysSinceStart);
  if (daysRemaining > 0) {
    return {
      state: hasAnyValue(series) ? "tooFewDays" : "noData",
      daysRemaining,
      sentence: tooEarlyForProgress(daysRemaining),
      areas: [],
    };
  }
  const lines = STATISTIC_SERIES_KEYS.map((key) =>
    progressOfSeries(key, series, goals),
  );
  return {
    state: hasAnyValue(series) ? "enough" : "noData",
    daysRemaining,
    sentence: progressSentence(period, lines),
    areas: groupedByArea(lines),
  };
}
