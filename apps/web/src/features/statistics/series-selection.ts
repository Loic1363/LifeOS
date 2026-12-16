import type { StatisticsSeriesKey } from "@lifeos/contracts";
import { SERIES_IN_ORDER } from "./series-catalogue";

export type SeriesSelection = readonly StatisticsSeriesKey[];

export interface SeriesPreset {
  readonly key: string;
  readonly label: string;
  readonly series: SeriesSelection;
}

export const ALL_PRESET = "all";
export const NONE_PRESET = "none";
export const CUSTOM_SELECTION = "custom";

function inOrder(keys: Iterable<string>): SeriesSelection {
  const wanted = new Set(keys);
  return SERIES_IN_ORDER.filter((key) => wanted.has(key));
}

export const MAIN_SERIES: SeriesSelection = inOrder([
  "weight",
  "sleepScore",
  "steps",
  "restingHeartRate",
  "alcoholicDrinks",
] satisfies StatisticsSeriesKey[]);

export const SERIES_PRESETS: readonly SeriesPreset[] = [
  { key: "main", label: "Main", series: MAIN_SERIES },
  {
    key: "sleep",
    label: "Sleep",
    series: inOrder([
      "sleepScore",
      "sleepDuration",
      "deepSleep",
    ] satisfies StatisticsSeriesKey[]),
  },
  {
    key: "body",
    label: "Body",
    series: inOrder([
      "weight",
      "restingHeartRate",
      "stress",
      "bodyBattery",
      "mood",
      "energy",
    ] satisfies StatisticsSeriesKey[]),
  },
  {
    key: "habits",
    label: "Habits",
    series: inOrder([
      "steps",
      "runningDistance",
      "alcoholicDrinks",
      "coffee",
      "water",
      "outings",
      "gymSets",
    ] satisfies StatisticsSeriesKey[]),
  },
  {
    key: "learning",
    label: "Learning",
    series: inOrder([
      "englishTime",
      "pagesRead",
      "newWords",
    ] satisfies StatisticsSeriesKey[]),
  },
  { key: ALL_PRESET, label: "All", series: SERIES_IN_ORDER },
  { key: NONE_PRESET, label: "None", series: [] },
];

function isSameSelection(
  first: SeriesSelection,
  second: SeriesSelection,
): boolean {
  return (
    first.length === second.length && first.every((key) => second.includes(key))
  );
}

export function presetOf(selected: SeriesSelection): string {
  return (
    SERIES_PRESETS.find(({ series }) => isSameSelection(series, selected))
      ?.key ?? CUSTOM_SELECTION
  );
}

export function presetSeries(key: string): SeriesSelection {
  return SERIES_PRESETS.find((preset) => preset.key === key)?.series ?? [];
}

export function selectedSeriesOf(text: string | null): SeriesSelection {
  if (text === ALL_PRESET || text === NONE_PRESET) {
    return presetSeries(text);
  }
  const named = inOrder(text?.split(",") ?? []);
  return named.length === 0 ? MAIN_SERIES : named;
}

export function selectionText(selected: SeriesSelection): string | null {
  const preset = presetOf(selected);
  if (preset === ALL_PRESET || preset === NONE_PRESET) {
    return preset;
  }
  return isSameSelection(selected, MAIN_SERIES)
    ? null
    : inOrder(selected).join(",");
}

export function toggledSeries(
  selected: SeriesSelection,
  key: StatisticsSeriesKey,
): SeriesSelection {
  return selected.includes(key)
    ? selected.filter((each) => each !== key)
    : inOrder([...selected, key]);
}
