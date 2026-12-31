import type {
  StatisticsLink,
  StatisticsLinkDelay,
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
    points: placedPoints(paired),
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
