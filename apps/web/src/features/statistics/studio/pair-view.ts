import type {
  StatisticsLink,
  StatisticsLinkDelay,
  StatisticsLinkDirection,
  StatisticsSeries,
} from "@lifeos/contracts";
import type { Wording } from "../../../style";
import { seriesLabel } from "../series-catalogue";
import { strengthWord, timingOf } from "./link-matrix-view";
import { seriesColorOf } from "./series-colors";

export type LagDays = 0 | 1;

const LAG_OF_DELAY: Readonly<Record<StatisticsLinkDelay, LagDays>> = {
  sameDay: 0,
  followingDay: 0,
  nextDay: 1,
  nextNight: 1,
  oneDayLater: 1,
};

export function lagOf(delay: StatisticsLinkDelay): LagDays {
  return LAG_OF_DELAY[delay];
}

export interface PairedValue {
  readonly day: number;
  readonly first: number;
  readonly second: number;
}

export function pairedValues(
  first: Pick<StatisticsSeries, "values">,
  second: Pick<StatisticsSeries, "values">,
  lag: LagDays,
): readonly PairedValue[] {
  return first.values.flatMap((value, day) => {
    const later = second.values[day + lag] ?? null;
    return value === null || later === null
      ? []
      : [{ day, first: value, second: later }];
  });
}

export interface PlacedPoint {
  readonly key: number;
  readonly across: number;
  readonly up: number;
}

function shareIn(value: number, lowest: number, highest: number): number {
  return highest === lowest ? 1 / 2 : (value - lowest) / (highest - lowest);
}

export function placedPoints(
  paired: readonly PairedValue[],
): readonly PlacedPoint[] {
  const firsts = paired.map(({ first }) => first);
  const seconds = paired.map(({ second }) => second);
  const [lowFirst, highFirst] = [Math.min(...firsts), Math.max(...firsts)];
  const [lowSecond, highSecond] = [Math.min(...seconds), Math.max(...seconds)];
  return paired.map(({ day, first, second }) => ({
    key: day,
    across: shareIn(first, lowFirst, highFirst),
    up: shareIn(second, lowSecond, highSecond),
  }));
}

export interface TrendEnd {
  readonly across: number;
  readonly up: number;
}

export interface TrendLine {
  readonly from: TrendEnd;
  readonly to: TrendEnd;
}

function meanOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clampedEnd(
  across: number,
  intercept: number,
  slope: number,
  towards: number,
): TrendEnd {
  const up = intercept + slope * across;
  if (up >= 0 && up <= 1) {
    return { across, up };
  }
  const bound = up > 1 ? 1 : 0;
  const reached = (bound - intercept) / slope;
  const nearest = Math.min(across, towards);
  const farthest = Math.max(across, towards);
  return {
    across: Math.min(Math.max(reached, nearest), farthest),
    up: bound,
  };
}

export function trendLineOf(
  points: readonly PlacedPoint[],
  direction: StatisticsLinkDirection,
): TrendLine | null {
  if (points.length < 2) {
    return null;
  }
  const acrosses = points.map(({ across }) => across);
  const meanAcross = meanOf(acrosses);
  const meanUp = meanOf(points.map(({ up }) => up));
  const spread = points.reduce(
    (sum, { across }) => sum + (across - meanAcross) ** 2,
    0,
  );
  if (spread === 0) {
    return null;
  }
  const slope =
    points.reduce(
      (sum, { across, up }) => sum + (across - meanAcross) * (up - meanUp),
      0,
    ) / spread;
  const agrees = direction === "together" ? slope > 0 : slope < 0;
  if (!agrees) {
    return null;
  }
  const intercept = meanUp - slope * meanAcross;
  const first = Math.min(...acrosses);
  const last = Math.max(...acrosses);
  return {
    from: clampedEnd(first, intercept, slope, last),
    to: clampedEnd(last, intercept, slope, first),
  };
}

export interface PairSide {
  readonly label: string;
  readonly color: string;
}

export interface PairFigure {
  readonly label: string;
  readonly value: string;
}

export interface PairView {
  readonly first: PairSide;
  readonly second: PairSide;
  readonly strength: StatisticsLink["strength"];
  readonly strengthLabel: string;
  readonly sentence: string;
  readonly points: readonly PlacedPoint[];
  readonly trend: TrendLine | null;
  readonly scatterLabel: string;
  readonly acrossLabel: string;
  readonly upLabel: string;
  readonly figures: readonly PairFigure[];
}

export function pairView(
  link: StatisticsLink,
  series: readonly StatisticsSeries[],
  wording: Wording,
): PairView {
  const words = wording.messages.studioInsights;
  const timing = timingOf(link.delay, wording);
  const lag = lagOf(link.delay);
  const values = (
    key: StatisticsLink["first"],
  ): Pick<StatisticsSeries, "values"> =>
    series.find((each) => each.key === key) ?? { values: [] };
  const paired = pairedValues(values(link.first), values(link.second), lag);
  const points = placedPoints(paired);
  const first = seriesLabel(link.first, wording);
  const second = seriesLabel(link.second, wording);
  const strengthLabel = strengthWord(link.strength, wording);
  return {
    first: { label: first, color: seriesColorOf(link.first) },
    second: { label: second, color: seriesColorOf(link.second) },
    strength: link.strength,
    strengthLabel,
    sentence:
      link.direction === "together"
        ? words.overview.together(timing)
        : words.overview.opposite(timing),
    points,
    trend: trendLineOf(points, link.direction),
    scatterLabel: words.overview.scatter(first, second, timing, paired.length),
    acrossLabel: first,
    upLabel: lag === 0 ? second : words.overview.laterAxis(second, timing),
    figures: [
      { label: words.overview.strength, value: strengthLabel },
      { label: words.overview.timing, value: timing },
      { label: words.overview.basedOn, value: words.values.days(link.days) },
    ],
  };
}
