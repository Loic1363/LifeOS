import {
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_SERIES,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { areaNames } from "../../style";
import {
  LINE_PATTERNS,
  areaLabels,
  type LinePattern,
  type OverlayArea,
} from "../../ui";

export const SERIES_LABELS: Readonly<Record<StatisticsSeriesKey, string>> = {
  weight: "Weight",
  sleepScore: "Sleep score",
  sleepDuration: "Sleep duration",
  deepSleep: "Deep sleep",
  lightSleep: "Light sleep",
  remSleep: "REM sleep",
  awakeTime: "Time awake",
  steps: "Steps",
  runningDistance: "Running",
  restingHeartRate: "Resting heart rate",
  stress: "Stress",
  bodyBattery: "Body Battery",
  alcoholicDrinks: "Alcoholic drinks",
  coffee: "Coffee",
  water: "Water",
  outings: "Outings",
  mood: "Mood",
  energy: "Energy",
  gymSets: "Gym sets",
  englishTime: "English time",
  pagesRead: "Pages read",
  newWords: "New words",
};

export const NEUTRAL_GROUP_LABEL = "Mood and energy";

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

function groupOf(area: OverlayArea): SeriesGroup {
  return {
    area,
    label: area === "neutral" ? NEUTRAL_GROUP_LABEL : areaLabels[area],
    series: STATISTICS_SERIES.filter(
      (key) => STATISTICS_AREA_OF_SERIES[key] === area,
    ).map((key, index) => ({
      key,
      label: SERIES_LABELS[key],
      area,
      pattern: LINE_PATTERNS[index] ?? "solid",
    })),
  };
}

export const SERIES_GROUPS: readonly SeriesGroup[] = [
  ...areaNames,
  "neutral" as const,
].map(groupOf);

export const SERIES_IN_ORDER: readonly StatisticsSeriesKey[] =
  SERIES_GROUPS.flatMap(({ series }) => series.map(({ key }) => key));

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
