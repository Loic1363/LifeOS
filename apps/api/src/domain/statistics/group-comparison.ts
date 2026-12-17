import { averageOf } from "../insights/series.js";
import { roundTo } from "../numbers/rounding.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../numbers/seeded-random.js";
import { spreadOf } from "./averages.js";
import { type DailyValues, presentValues } from "./daily-values.js";
import type { ReadinessState } from "./series-links.js";
import {
  COMPARISON_CONFIDENCE,
  COMPARISON_MINIMUM_DAYS,
  COMPARISON_RESAMPLES,
  COMPARISON_SEED,
} from "./statistics-thresholds.js";

export interface GroupAverage {
  readonly average: number | null;
  readonly days: number;
}

export interface Difference {
  readonly value: number;
  readonly low: number;
  readonly high: number;
  readonly clear: boolean;
}

export interface GroupComparison {
  readonly one: GroupAverage;
  readonly other: GroupAverage;
  readonly difference: Difference | null;
}

const KEPT_DECIMALS = 9;
const TAILS = 2;

function resampledAverage(
  values: readonly number[],
  random: SeededRandom,
): number {
  const total = values.reduce(
    (sum) => sum + (values[Math.floor(random.next() * values.length)] ?? 0),
    0,
  );
  return total / values.length;
}

export function differenceBetween(
  one: readonly number[],
  other: readonly number[],
): Difference | null {
  const average = averageOf(one);
  const against = averageOf(other);
  if (average === null || against === null) {
    return null;
  }
  const random = createSeededRandom(COMPARISON_SEED);
  const resampled = Array.from(
    { length: COMPARISON_RESAMPLES },
    () => resampledAverage(one, random) - resampledAverage(other, random),
  ).sort((left, right) => left - right);
  const cut = Math.floor(
    (COMPARISON_RESAMPLES * (1 - COMPARISON_CONFIDENCE)) / TAILS,
  );
  const low = roundTo(resampled[cut] ?? 0, KEPT_DECIMALS);
  const high = roundTo(resampled.at(-1 - cut) ?? 0, KEPT_DECIMALS);
  return {
    value: roundTo(average - against, KEPT_DECIMALS),
    low,
    high,
    clear: low > 0 || high < 0,
  };
}

export function groupAverage(
  values: readonly number[],
  minimumDays = COMPARISON_MINIMUM_DAYS,
): GroupAverage {
  return {
    average: values.length < minimumDays ? null : averageOf(values),
    days: values.length,
  };
}

export function compareGroups(
  one: readonly number[],
  other: readonly number[],
  minimumDays = COMPARISON_MINIMUM_DAYS,
): GroupComparison {
  const isReady = Math.min(one.length, other.length) >= minimumDays;
  return {
    one: groupAverage(one, minimumDays),
    other: groupAverage(other, minimumDays),
    difference: isReady ? differenceBetween(one, other) : null,
  };
}

export function usualSpread(values: DailyValues): number {
  const present = presentValues(values);
  return spreadOf(present, averageOf(present) ?? 0);
}

export function sizeAgainst(
  difference: Difference | null,
  spread: number,
): number {
  return difference === null || spread === 0
    ? 0
    : Math.abs(difference.value) / spread;
}

function rankOf(difference: Difference | null): number {
  if (difference === null) {
    return 2;
  }
  return difference.clear ? 0 : 1;
}

export function inOrderOfSize<
  Line extends { readonly difference: Difference | null },
>(lines: readonly Line[], sizeOf: (line: Line) => number): readonly Line[] {
  return [...lines].sort(
    (left, right) =>
      rankOf(left.difference) - rankOf(right.difference) ||
      sizeOf(right) - sizeOf(left),
  );
}

export function readingState(
  holdsValues: boolean,
  differences: readonly (Difference | null)[],
): ReadinessState {
  if (!holdsValues) {
    return "noData";
  }
  return differences.some((difference) => difference !== null)
    ? "enough"
    : "tooFewDays";
}
