import type { CalendarColor } from "./calendar-color.js";

export const AUTOMATIC_SOURCE_KEYS = [
  "belgianHolidays",
  "runs",
  "outings",
] as const;

export type AutomaticSourceKey = (typeof AUTOMATIC_SOURCE_KEYS)[number];

export interface AutomaticSource {
  readonly key: AutomaticSourceKey;
  readonly name: string;
  readonly color: CalendarColor;
}

export type SourceSwitches = Readonly<Record<AutomaticSourceKey, boolean>>;

export interface SourceView {
  readonly visible: boolean;
  readonly sources: SourceSwitches;
}

export const EVERY_SOURCE_INCLUDED: SourceSwitches = {
  belgianHolidays: true,
  runs: true,
  outings: true,
};

export const NO_SOURCE_INCLUDED: SourceSwitches = {
  belgianHolidays: false,
  runs: false,
  outings: false,
};

export const AUTOMATIC_SOURCES: readonly AutomaticSource[] = [
  { key: "belgianHolidays", name: "Belgian holidays", color: "neutral" },
  { key: "runs", name: "Runs", color: "activity" },
  { key: "outings", name: "Outings", color: "social" },
];

export function isAutomaticSourceKey(
  value: string,
): value is AutomaticSourceKey {
  return AUTOMATIC_SOURCE_KEYS.some((key) => key === value);
}

export function sourcesShownBy(views: readonly SourceView[]): SourceSwitches {
  const shown = (key: AutomaticSourceKey): boolean =>
    views.some((view) => view.visible && view.sources[key]);
  return {
    belgianHolidays: shown("belgianHolidays"),
    runs: shown("runs"),
    outings: shown("outings"),
  };
}
