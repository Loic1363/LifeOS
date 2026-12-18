import { averageOf } from "../insights/series.js";
import { roundTo } from "../numbers/rounding.js";
import {
  type SeededRandom,
  createSeededRandom,
} from "../numbers/seeded-random.js";
import { spreadOf } from "./averages.js";
import { keptDiscoveries } from "./chance.js";
import { type DailyValues, presentValues } from "./daily-values.js";
import {
  type Difference,
  type GroupAverage,
  groupAverage,
} from "./group-comparison.js";
import { independentDays } from "./rank-correlation.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  ADJUSTED_COMPARISON_CONFIDENCE,
  ADJUSTED_COMPARISON_FALSE_DISCOVERY_RATE,
  COMPARISON_MINIMUM_DAYS,
  COMPARISON_RESAMPLES,
  COMPARISON_SEED,
} from "./statistics-thresholds.js";
import { type AdjustedValues, withoutTimePatterns } from "./time-patterns.js";

export interface AdjustedSeries {
  readonly plain: DailyValues;
  readonly adjusted: AdjustedValues | null;
}

export interface TestedDifference extends Difference {
  readonly chance: number;
}

export interface AdjustedComparison {
  readonly one: GroupAverage;
  readonly other: GroupAverage;
  readonly difference: TestedDifference | null;
}

interface Sample {
  readonly average: number;
  readonly squaredError: number;
}

const KEPT_DECIMALS = 9;

export function adjustedSeries(
  period: StatisticsPeriod,
  values: DailyValues,
): AdjustedSeries {
  return { plain: values, adjusted: withoutTimePatterns(period, values) };
}

export function valuesAt(
  positions: readonly number[],
  values: DailyValues,
): readonly number[] {
  return presentValues(positions.map((position) => values[position] ?? null));
}

function sampleOf(values: readonly number[]): Sample {
  const average = averageOf(values) ?? 0;
  return {
    average,
    squaredError: spreadOf(values, average) ** 2 / values.length,
  };
}

function resampled(values: readonly number[], random: SeededRandom): Sample {
  const days = values.length;
  let total = 0;
  let squares = 0;
  for (let drawn = 0; drawn < days; drawn += 1) {
    const value = values[Math.floor(random.next() * days)] ?? 0;
    total += value;
    squares += value * value;
  }
  const average = total / days;
  const variance = Math.max(0, squares / days - average * average);
  return { average, squaredError: variance / (days - 1) };
}

function errorOfDifference(one: Sample, other: Sample): number {
  return Math.sqrt(one.squaredError + other.squaredError);
}

export function testedDifference(
  one: readonly number[],
  other: readonly number[],
  widening = 1,
): TestedDifference {
  const [first, second] = [sampleOf(one), sampleOf(other)];
  const value = first.average - second.average;
  const error = errorOfDifference(first, second);
  const random = createSeededRandom(COMPARISON_SEED);
  const deviations = Array.from({ length: COMPARISON_RESAMPLES }, () => {
    const [drawn, against] = [resampled(one, random), resampled(other, random)];
    const distance = Math.abs(drawn.average - against.average - value);
    const drawnError = errorOfDifference(drawn, against);
    return distance === 0 ? 0 : distance / (drawnError || error);
  }).sort((left, right) => left - right);
  const reach =
    (deviations[
      Math.ceil(COMPARISON_RESAMPLES * ADJUSTED_COMPARISON_CONFIDENCE) - 1
    ] ?? 0) *
    error *
    widening;
  const shown = roundTo(value, KEPT_DECIMALS);
  const low = roundTo(value - reach, KEPT_DECIMALS);
  const high = roundTo(value + reach, KEPT_DECIMALS);
  const asFar = deviations.filter(
    (deviation) => deviation * error * widening >= Math.abs(value),
  ).length;
  return {
    value: shown,
    low,
    high,
    clear: low > 0 || high < 0,
    chance: (asFar + 1) / (COMPARISON_RESAMPLES + 1),
  };
}

function wideningFor(
  { values, days, freedom }: AdjustedValues,
  one: readonly number[],
  other: readonly number[],
): number {
  const inGroup = (positions: readonly number[], side: number) => {
    const average = averageOf(valuesAt(positions, values)) ?? 0;
    return positions.flatMap((position) => {
      const value = values[position] ?? null;
      return value === null ? [] : [{ position, side, rest: value - average }];
    });
  };
  const compared = [...inGroup(one, 1), ...inGroup(other, 0)].sort(
    (left, right) => left.position - right.position,
  );
  const share = averageOf(compared.map(({ side }) => side)) ?? 0;
  const independent = independentDays(
    compared.map(({ side }) => side - share),
    compared.map(({ rest }) => rest),
    compared.map(({ position }) => position),
  );
  return Math.sqrt((compared.length / independent) * (days / freedom));
}

export function compareDays(
  { plain, adjusted }: AdjustedSeries,
  one: readonly number[],
  other: readonly number[],
): AdjustedComparison {
  const [first, second] = [valuesAt(one, plain), valuesAt(other, plain)];
  const isReady =
    Math.min(first.length, second.length) >= COMPARISON_MINIMUM_DAYS;
  return {
    one: groupAverage(first),
    other: groupAverage(second),
    difference:
      isReady && adjusted !== null
        ? testedDifference(
            valuesAt(one, adjusted.values),
            valuesAt(other, adjusted.values),
            wideningFor(adjusted, one, other),
          )
        : null,
  };
}

export function protectionOver(
  differences: readonly (TestedDifference | null)[],
): (difference: TestedDifference | null) => Difference | null {
  const kept = new Set(
    keptDiscoveries(
      differences.filter((difference) => difference !== null),
      ADJUSTED_COMPARISON_FALSE_DISCOVERY_RATE,
    ),
  );
  return (difference) => {
    if (difference === null) {
      return null;
    }
    const { value, low, high, clear } = difference;
    return { value, low, high, clear: clear && kept.has(difference) };
  };
}

export function protectedLines<
  Line extends { readonly difference: TestedDifference | null },
>(
  lines: readonly Line[],
): readonly (Omit<Line, "difference"> & {
  readonly difference: Difference | null;
})[] {
  const withProtection = protectionOver(
    lines.map(({ difference }) => difference),
  );
  return lines.map((line) => ({
    ...line,
    difference: withProtection(line.difference),
  }));
}
