import type { DailySeries, DailyValues } from "./daily-values.js";
import { chanceOfCoefficient, keptDiscoveries } from "./chance.js";
import {
  type Vector,
  averageRanks,
  cosineOf,
  independentDirections,
  resemblanceAfter,
  residualsOf,
} from "./rank-correlation.js";
import {
  STATISTIC_SERIES,
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
  areLinkedByConstruction,
} from "./statistic-series.js";
import { type StatisticsPeriod, weekdayAt } from "./statistics-period.js";
import {
  LINK_CLEAR_STRENGTH,
  LINK_FALSE_DISCOVERY_RATE,
  LINK_MINIMUM_FREEDOM,
  LINK_MINIMUM_PAIRED_DAYS,
  LINK_MINIMUM_STRENGTH,
  LINK_MINIMUM_VARIED_DAYS,
  LINK_STRONG_STRENGTH,
  RESEMBLANCE_DAYS,
} from "./statistics-thresholds.js";

export const LINK_DIRECTIONS = ["together", "opposite"] as const;
export const LINK_STRENGTHS = ["light", "clear", "strong"] as const;
export const LINK_DELAYS = [
  "sameDay",
  "followingDay",
  "nextDay",
  "nextNight",
  "oneDayLater",
] as const;
export const READINESS_STATES = ["noData", "tooFewDays", "enough"] as const;

export type LinkDirection = (typeof LINK_DIRECTIONS)[number];
export type LinkStrength = (typeof LINK_STRENGTHS)[number];
export type LinkDelay = (typeof LINK_DELAYS)[number];
export type ReadinessState = (typeof READINESS_STATES)[number];
export type LagDays = 0 | 1;

export interface SeriesLink {
  readonly first: StatisticSeriesKey;
  readonly second: StatisticSeriesKey;
  readonly lagDays: LagDays;
  readonly delay: LinkDelay;
  readonly direction: LinkDirection;
  readonly strength: LinkStrength;
  readonly coefficient: number;
  readonly days: number;
}

export interface Readiness {
  readonly state: ReadinessState;
  readonly pairedDays: number;
  readonly daysNeeded: number;
}

export interface PairedDays {
  readonly positions: readonly number[];
  readonly first: Vector;
  readonly second: Vector;
}

export interface LinkMeasure {
  readonly coefficient: number;
  readonly plainCoefficient: number;
  readonly chance: number;
  readonly days: number;
}

interface LinkCandidate {
  readonly first: StatisticSeriesKey;
  readonly second: StatisticSeriesKey;
  readonly lagDays: LagDays;
}

type MeasuredLink = LinkCandidate & LinkMeasure;

const MONDAY = 1;
const SUNDAY = 7;
const WEEKDAYS_AFTER_MONDAY = Array.from(
  { length: SUNDAY - MONDAY },
  (_, index) => MONDAY + 1 + index,
);

export function pairedDays(
  first: DailyValues,
  second: DailyValues,
  lagDays: LagDays,
): PairedDays {
  const pairs = first.flatMap((value, position) => {
    const later = second[position + lagDays] ?? null;
    return value === null || later === null ? [] : [{ position, value, later }];
  });
  return {
    positions: pairs.map((pair) => pair.position),
    first: pairs.map((pair) => pair.value),
    second: pairs.map((pair) => pair.later),
  };
}

function daysAwayFromMostCommon(values: Vector): number {
  const counts = new Map<number, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return values.length - Math.max(0, ...counts.values());
}

function independentDays(
  first: Vector,
  second: Vector,
  positions: readonly number[],
): number {
  const days = positions.length;
  let inflation = 1;
  for (let gap = 1; gap <= RESEMBLANCE_DAYS; gap += 1) {
    inflation +=
      2 *
      (1 - gap / days) *
      resemblanceAfter(first, positions, gap) *
      resemblanceAfter(second, positions, gap);
  }
  return days / Math.max(1, inflation);
}

export function measureLink(
  period: StatisticsPeriod,
  { positions, first, second }: PairedDays,
): LinkMeasure | null {
  const days = positions.length;
  if (
    days < LINK_MINIMUM_PAIRED_DAYS ||
    daysAwayFromMostCommon(first) < LINK_MINIMUM_VARIED_DAYS ||
    daysAwayFromMostCommon(second) < LINK_MINIMUM_VARIED_DAYS
  ) {
    return null;
  }
  const level = positions.map(() => 1);
  const weekdays = positions.map((position) => weekdayAt(period, position));
  const habits = independentDirections([
    level,
    positions,
    ...WEEKDAYS_AFTER_MONDAY.map((weekday) =>
      weekdays.map((each) => (each === weekday ? 1 : 0)),
    ),
  ]);
  const firstRanks = averageRanks(first);
  const secondRanks = averageRanks(second);
  const firstRest = residualsOf(firstRanks, habits);
  const secondRest = residualsOf(secondRanks, habits);
  const freedom =
    independentDays(firstRest, secondRest, positions) - habits.length - 2;
  if (freedom < LINK_MINIMUM_FREEDOM) {
    return null;
  }
  const coefficient = cosineOf(firstRest, secondRest);
  const centred = independentDirections([level]);
  return {
    coefficient,
    plainCoefficient: cosineOf(
      residualsOf(firstRanks, centred),
      residualsOf(secondRanks, centred),
    ),
    chance: chanceOfCoefficient(coefficient, freedom),
    days,
  };
}

function inOrderOfTime(
  first: StatisticSeriesKey,
  second: StatisticSeriesKey,
): LinkCandidate {
  return STATISTIC_SERIES[second].ofTheNight
    ? { first: second, second: first, lagDays: 0 }
    : { first, second, lagDays: 0 };
}

export const LINK_CANDIDATES: readonly LinkCandidate[] =
  STATISTIC_SERIES_KEYS.flatMap((first, index) =>
    STATISTIC_SERIES_KEYS.slice(index + 1)
      .filter((second) => !areLinkedByConstruction(first, second))
      .flatMap((second) => [
        inOrderOfTime(first, second),
        { first, second, lagDays: 1 as const },
        { first: second, second: first, lagDays: 1 as const },
      ]),
  );

export function delayOf({
  first,
  second,
  lagDays,
}: Pick<SeriesLink, "first" | "second" | "lagDays">): LinkDelay {
  const afterANight = STATISTIC_SERIES[first].ofTheNight;
  if (lagDays === 0) {
    return afterANight ? "followingDay" : "sameDay";
  }
  if (afterANight) {
    return "oneDayLater";
  }
  return STATISTIC_SERIES[second].ofTheNight ? "nextNight" : "nextDay";
}

export function strengthOf(coefficient: number): LinkStrength | null {
  const strength = Math.abs(coefficient);
  if (strength < LINK_MINIMUM_STRENGTH) {
    return null;
  }
  if (strength < LINK_CLEAR_STRENGTH) {
    return "light";
  }
  return strength < LINK_STRONG_STRENGTH ? "clear" : "strong";
}

function pairKey({ first, second }: LinkCandidate): string {
  return [first, second].sort().join();
}

function byStrength(
  left: Pick<SeriesLink, "coefficient" | "days">,
  right: Pick<SeriesLink, "coefficient" | "days">,
): number {
  return (
    Math.abs(right.coefficient) - Math.abs(left.coefficient) ||
    right.days - left.days
  );
}

function strongestOfEachPair(
  links: readonly MeasuredLink[],
): readonly MeasuredLink[] {
  const strongest = new Map<string, MeasuredLink>();
  for (const link of [...links].sort(byStrength)) {
    const key = pairKey(link);
    if (!strongest.has(key)) {
      strongest.set(key, link);
    }
  }
  return [...strongest.values()];
}

export function strongestLinks(
  period: StatisticsPeriod,
  series: DailySeries,
): readonly SeriesLink[] {
  const measured = LINK_CANDIDATES.flatMap((candidate) => {
    const measure = measureLink(
      period,
      pairedDays(
        series[candidate.first],
        series[candidate.second],
        candidate.lagDays,
      ),
    );
    return measure === null ? [] : [{ ...candidate, ...measure }];
  });
  const reliable = keptDiscoveries(measured, LINK_FALSE_DISCOVERY_RATE).filter(
    ({ coefficient, plainCoefficient }) =>
      Math.sign(coefficient) === Math.sign(plainCoefficient),
  );
  return strongestOfEachPair(reliable).flatMap(
    ({ first, second, lagDays, coefficient, days }) => {
      const strength = strengthOf(coefficient);
      return strength === null
        ? []
        : [
            {
              first,
              second,
              lagDays,
              delay: delayOf({ first, second, lagDays }),
              direction: coefficient > 0 ? "together" : "opposite",
              strength,
              coefficient,
              days,
            },
          ];
    },
  );
}

export function hasAnyValue(series: DailySeries): boolean {
  return STATISTIC_SERIES_KEYS.some((key) =>
    series[key].some((value) => value !== null),
  );
}

export function readinessOf(series: DailySeries): Readiness {
  const paired = Math.max(
    ...LINK_CANDIDATES.map(
      ({ first, second, lagDays }) =>
        pairedDays(series[first], series[second], lagDays).positions.length,
    ),
  );
  const daysNeeded = Math.max(0, LINK_MINIMUM_PAIRED_DAYS - paired);
  return {
    state: !hasAnyValue(series)
      ? "noData"
      : daysNeeded > 0
        ? "tooFewDays"
        : "enough",
    pairedDays: paired,
    daysNeeded,
  };
}
