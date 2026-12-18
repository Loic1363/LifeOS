import {
  adjustedSeries,
  compareDays,
  protectedLines,
} from "./adjusted-comparison.js";
import { type DailySeries, type DailyValues } from "./daily-values.js";
import { differenceTexts, listed, sideAtMoment } from "./difference-wording.js";
import {
  type GroupComparison,
  inOrderOfSize,
  sizeAgainst,
  usualSpread,
} from "./group-comparison.js";
import { isMeasuredTogether } from "./habits.js";
import {
  type LagDays,
  type ReadinessState,
  hasAnyValue,
} from "./series-links.js";
import {
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  type StatisticArea,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  BEST_DAYS_MINIMUM_DAYS,
  BEST_DAYS_SHARE,
  COMPARISON_MINIMUM_DAYS,
  MOST_NAMED_DIFFERENCES,
} from "./statistics-thresholds.js";

export const BEST_DAY_MEASURES = [
  "mood",
  "energy",
  "sleepScore",
] as const satisfies readonly StatisticSeriesKey[];

export type BestDayMeasure = (typeof BEST_DAY_MEASURES)[number];
export type BestDaysState = ReadinessState | "tooAlike";

export interface DayGroup {
  readonly limit: number;
  readonly positions: readonly number[];
}

export interface BestDaySeries extends GroupComparison {
  readonly key: StatisticSeriesKey;
  readonly momentText: string;
  readonly measuredTogether: boolean;
}

export interface BestDays {
  readonly measure: BestDayMeasure;
  readonly state: BestDaysState;
  readonly sentence: string;
  readonly daysNeeded: number;
  readonly best: DayGroup | null;
  readonly worst: DayGroup | null;
  readonly series: readonly BestDaySeries[];
}

interface DatedValue {
  readonly position: number;
  readonly value: number;
}

const HABIT_AREAS: ReadonlySet<StatisticArea> = new Set<StatisticArea>([
  "activity",
  "drinks",
  "social",
  "gym",
  "learning",
]);

function nearestToTheShare(
  days: readonly DatedValue[],
  limits: readonly number[],
  isIn: (value: number, limit: number) => boolean,
): DayGroup | null {
  const wanted = days.length * BEST_DAYS_SHARE;
  const [nearest] = limits
    .map((limit) => ({
      limit,
      positions: days
        .filter(({ value }) => isIn(value, limit))
        .map(({ position }) => position),
    }))
    .filter(({ positions }) => positions.length >= COMPARISON_MINIMUM_DAYS)
    .sort(
      (left, right) =>
        Math.abs(left.positions.length - wanted) -
          Math.abs(right.positions.length - wanted) ||
        left.positions.length - right.positions.length,
    );
  return nearest ?? null;
}

export function bestAndWorstDays(values: DailyValues): {
  readonly best: DayGroup;
  readonly worst: DayGroup;
} | null {
  const days = values.flatMap((value, position) =>
    value === null ? [] : [{ position, value }],
  );
  const limits = [...new Set(days.map(({ value }) => value))];
  const best = nearestToTheShare(
    days,
    limits,
    (value, limit) => value >= limit,
  );
  const worst = nearestToTheShare(
    days,
    limits,
    (value, limit) => value <= limit,
  );
  return best === null || worst === null || best.limit <= worst.limit
    ? null
    : { best, worst };
}

function lagBeforeGoodDay(key: StatisticSeriesKey): LagDays {
  return HABIT_AREAS.has(STATISTIC_SERIES[key].area) ? 1 : 0;
}

function momentText(key: StatisticSeriesKey, measure: BestDayMeasure): string {
  if (lagBeforeGoodDay(key) === 1) {
    return "the day before";
  }
  const afterANight = STATISTIC_SERIES[measure].ofTheNight;
  if (STATISTIC_SERIES[key].ofTheNight) {
    return afterANight ? "the same night" : "the night before";
  }
  return afterANight ? "the following day" : "the same day";
}

function positionsFor(
  key: StatisticSeriesKey,
  { positions }: DayGroup,
): readonly number[] {
  return positions.map((position) => position - lagBeforeGoodDay(key));
}

function compareSeries(
  period: StatisticsPeriod,
  measure: BestDayMeasure,
  series: DailySeries,
  best: DayGroup,
  worst: DayGroup,
): readonly BestDaySeries[] {
  const compared = STATISTIC_SERIES_KEYS.filter((key) => key !== measure).map(
    (key) => ({
      key,
      momentText: momentText(key, measure),
      measuredTogether: isMeasuredTogether(key, measure),
      ...compareDays(
        adjustedSeries(period, series[key]),
        positionsFor(key, best),
        positionsFor(key, worst),
      ),
    }),
  );
  return protectedLines(compared);
}

export const NO_SERIES_CLEAR =
  "Nothing is clear yet: no series differs reliably between your best and worst days.";
export const DAYS_TOO_ALIKE =
  "Nothing is clear yet: your days are too alike to tell the best from the worst.";

export function tooFewBestDays(daysNeeded: number): string {
  return `Nothing is clear yet. Best and worst days need ${String(BEST_DAYS_MINIMUM_DAYS)} days with a value: ${String(daysNeeded)} more ${daysNeeded === 1 ? "day" : "days"}.`;
}

export function differenceInWords({
  key,
  momentText: moment,
  difference,
}: Pick<BestDaySeries, "key" | "momentText" | "difference">): string {
  return difference === null
    ? ""
    : `${sideAtMoment(key, difference, moment)} (${differenceTexts(key, difference).text})`;
}

function groupsInWords(
  measure: BestDayMeasure,
  best: DayGroup,
  worst: DayGroup,
): string {
  const name = measure === "sleepScore" ? "sleep score" : measure;
  return `On days when your ${name} is ${String(best.limit)} or more, against ${String(worst.limit)} or less`;
}

export function bestDaysOf(
  period: StatisticsPeriod,
  measure: BestDayMeasure,
  series: DailySeries,
): BestDays {
  const days = series[measure].filter((value) => value !== null).length;
  const daysNeeded = Math.max(0, BEST_DAYS_MINIMUM_DAYS - days);
  const groups = daysNeeded > 0 ? null : bestAndWorstDays(series[measure]);
  if (groups === null) {
    const isShort = daysNeeded > 0;
    const waiting = isShort ? "tooFewDays" : "tooAlike";
    return {
      measure,
      state: hasAnyValue(series) ? waiting : "noData",
      sentence: isShort ? tooFewBestDays(daysNeeded) : DAYS_TOO_ALIKE,
      daysNeeded,
      best: null,
      worst: null,
      series: [],
    };
  }
  const { best, worst } = groups;
  const ranked = inOrderOfSize(
    compareSeries(period, measure, series, best, worst),
    ({ key, difference }) => sizeAgainst(difference, usualSpread(series[key])),
  );
  const apart = ranked.filter(({ measuredTogether }) => !measuredTogether);
  const clearest = apart
    .filter(({ difference }) => difference?.clear === true)
    .slice(0, MOST_NAMED_DIFFERENCES);
  return {
    measure,
    state: "enough",
    sentence:
      clearest.length === 0
        ? NO_SERIES_CLEAR
        : `${groupsInWords(measure, best, worst)}: ${listed(clearest.map(differenceInWords))}.`,
    daysNeeded,
    best,
    worst,
    series: [
      ...apart,
      ...ranked.filter(({ measuredTogether }) => measuredTogether),
    ],
  };
}
