import {
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_SERIES,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { areaNames, type Wording } from "../../style";
import { LINE_PATTERNS, type LinePattern, type OverlayArea } from "../../ui";

export interface CatalogueSeries {
  readonly key: StatisticsSeriesKey;
  readonly label: string;
  readonly area: OverlayArea;
  readonly pattern: LinePattern;
}

export interface SeriesGroup {
  readonly area: OverlayArea;
  readonly label: string;
  readonly series: readonly CatalogueSeries[];
}

const AREAS_IN_ORDER: readonly OverlayArea[] = [...areaNames, "neutral"];

function seriesOfArea(area: OverlayArea): readonly StatisticsSeriesKey[] {
  return STATISTICS_SERIES.filter(
    (key) => STATISTICS_AREA_OF_SERIES[key] === area,
  );
}

export const SERIES_IN_ORDER: readonly StatisticsSeriesKey[] =
  AREAS_IN_ORDER.flatMap(seriesOfArea);

export function seriesLabel(
  key: StatisticsSeriesKey,
  { messages }: Wording,
): string {
  return messages.statistics.series[key];
}

export function areaGroupLabel(
  area: OverlayArea,
  { messages }: Wording,
): string {
  return area === "neutral"
    ? messages.statistics.moodAndEnergy
    : messages.common.areas[area];
}

function groupOf(area: OverlayArea, wording: Wording): SeriesGroup {
  return {
    area,
    label: areaGroupLabel(area, wording),
    series: seriesOfArea(area).map((key, index) => ({
      key,
      label: seriesLabel(key, wording),
      area,
      pattern: LINE_PATTERNS[index] ?? "solid",
    })),
  };
}

export function seriesGroups(wording: Wording): readonly SeriesGroup[] {
  return AREAS_IN_ORDER.map((area) => groupOf(area, wording));
}

const MEASURED_FROM_ZERO: ReadonlySet<StatisticsSeriesKey> = new Set([
  "awakeTime",
  "steps",
  "runningDistance",
  "alcoholicDrinks",
  "coffee",
  "water",
  "outings",
  "gymSets",
  "englishTime",
  "pagesRead",
  "newWords",
]);

export function startsAtZero(key: StatisticsSeriesKey): boolean {
  return MEASURED_FROM_ZERO.has(key);
}
