import type {
  StatisticsLink,
  StatisticsLinkDelay,
  StatisticsLinkDirection,
  StatisticsLinkStrength,
  StatisticsSeriesKey,
} from "@lifeos/contracts";
import type { Wording } from "../../../style";
import { SERIES_IN_ORDER, seriesLabel } from "../series-catalogue";
import { seriesColorOf } from "./series-colors";

export interface MatrixSeries {
  readonly key: StatisticsSeriesKey;
  readonly label: string;
  readonly color: string;
}

export interface MatrixDot {
  readonly direction: StatisticsLinkDirection;
  readonly strength: StatisticsLinkStrength;
  readonly name: string;
}

export interface MatrixCell {
  readonly key: string;
  readonly diagonal: number;
  readonly dot: MatrixDot | null;
}

export interface LinkMatrixView {
  readonly rows: readonly MatrixSeries[];
  readonly columns: readonly MatrixSeries[];
  readonly cells: readonly (readonly MatrixCell[])[];
}

export function pairKeyOf(
  first: StatisticsSeriesKey,
  second: StatisticsSeriesKey,
): string {
  return [first, second].sort().join("|");
}

export function linkKeyOf({ first, second }: StatisticsLink): string {
  return pairKeyOf(first, second);
}

export function timingOf(delay: StatisticsLinkDelay, wording: Wording): string {
  return wording.messages.studioInsights.timings[delay];
}

export function strengthWord(
  strength: StatisticsLinkStrength,
  wording: Wording,
): string {
  return wording.messages.statistics.overview.strengths[strength];
}

export function linkName(link: StatisticsLink, wording: Wording): string {
  const words = wording.messages.studioInsights;
  return words.overview.pairName(
    seriesLabel(link.first, wording),
    seriesLabel(link.second, wording),
    words.directions[link.direction],
    timingOf(link.delay, wording),
    strengthWord(link.strength, wording),
    link.days,
  );
}

export function linkedSeries(
  links: readonly StatisticsLink[],
): readonly StatisticsSeriesKey[] {
  const linked = new Set(links.flatMap(({ first, second }) => [first, second]));
  return SERIES_IN_ORDER.filter((key) => linked.has(key));
}

function matrixSeries(
  key: StatisticsSeriesKey,
  wording: Wording,
): MatrixSeries {
  return { key, label: seriesLabel(key, wording), color: seriesColorOf(key) };
}

export function linkMatrixView(
  links: readonly StatisticsLink[],
  wording: Wording,
): LinkMatrixView | null {
  const series = linkedSeries(links).map((key) => matrixSeries(key, wording));
  if (series.length < 2) {
    return null;
  }
  const byPair = new Map(links.map((link) => [linkKeyOf(link), link]));
  const rows = series.slice(1);
  return {
    rows,
    columns: series.slice(0, -1),
    cells: rows.map((row, rowIndex) =>
      series.slice(0, rowIndex + 1).map((column, columnIndex) => {
        const key = pairKeyOf(row.key, column.key);
        const link = byPair.get(key);
        return {
          key,
          diagonal: rowIndex - columnIndex,
          dot:
            link === undefined
              ? null
              : {
                  direction: link.direction,
                  strength: link.strength,
                  name: linkName(link, wording),
                },
        };
      }),
    ),
  };
}

export function chosenLinkOf(
  links: readonly StatisticsLink[],
  chosen: string | null,
): StatisticsLink | null {
  return links.find((link) => linkKeyOf(link) === chosen) ?? links[0] ?? null;
}
