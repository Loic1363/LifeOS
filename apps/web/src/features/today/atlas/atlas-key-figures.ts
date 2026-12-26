import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import { stretchParts, type StretchParts } from "../../../data";
import type { AreaName, Wording } from "../../../style";
import type { KpiCardProps } from "../../../ui";
import { NO_VALUE } from "../day-kpis";
import { keyFigures, type KeyFigure } from "../source/source-hero";

export const MEASURED_FIGURE_AREAS: readonly AreaName[] = [
  "body",
  "sleep",
  "activity",
  "heart",
];

const MILLISECONDS_PER_MINUTE = 60_000;
const UNITS_IN_A_FIGURE = 2;

export interface DurationUnit {
  readonly amount: number;
  readonly unit: string;
}

function unitsOf(
  parts: StretchParts,
  wording: Wording,
): readonly DurationUnit[] {
  const units = wording.messages.formats.stretch.units;
  return [
    { amount: parts.months, unit: units.months },
    { amount: parts.days, unit: units.days },
    { amount: parts.hours, unit: units.hours },
    { amount: parts.minutes, unit: units.minutes },
  ];
}

export function largestUnitsOf(
  parts: StretchParts,
  wording: Wording,
): readonly DurationUnit[] {
  const largest = unitsOf(parts, wording);
  const first = largest.findIndex((unit) => unit.amount > 0);
  return first === -1 ? largest.slice(-1) : largest.slice(first);
}

function largestUnits(
  parts: StretchParts,
  wording: Wording,
): readonly string[] {
  const { formatAmount } = wording.formats;
  return largestUnitsOf(parts, wording).map(({ amount, unit }) =>
    formatAmount(amount, unit),
  );
}

export function stretchFigure(
  parts: StretchParts,
  wording: Wording,
): {
  readonly value: string;
  readonly unit?: string;
} {
  const shown = largestUnits(parts, wording).slice(0, UNITS_IN_A_FIGURE + 1);
  if (shown.length <= 1) {
    return { value: shown.join(" ") };
  }
  const value = shown.slice(0, -1).join(" ");
  const last = shown.at(-1);
  return last === undefined ? { value } : { value, unit: last };
}

export function shortDuration(parts: StretchParts, wording: Wording): string {
  return largestUnits(parts, wording).slice(0, UNITS_IN_A_FIGURE).join(" ");
}

function recordLine(
  stretch: Extract<AlcoholFreeStretchResponse, { state: "counting" }>,
  now: Date,
  wording: Wording,
): string {
  const words = wording.messages.today.alcoholFree;
  const { start, end } = stretch.longestStretch;
  if (end === null) {
    return words.longestYet;
  }
  const record = new Date(end).getTime() - new Date(start).getTime();
  const current =
    now.getTime() - new Date(stretch.currentStretchStart).getTime();
  const remaining = record - current;
  if (remaining <= 0) {
    return words.longestYet;
  }
  if (remaining < MILLISECONDS_PER_MINUTE) {
    return words.toBeatRecord(words.underAMinute);
  }
  const parts = stretchParts(now, new Date(now.getTime() + remaining));
  return words.toBeatRecord(shortDuration(parts, wording));
}

export function alcoholFreeFigure(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
  wording: Wording,
): KpiCardProps {
  const words = wording.messages.today.alcoholFree;
  const base = { label: words.label, marker: "drinks" as const };
  if (stretch === undefined) {
    return { ...base, value: NO_VALUE };
  }
  if (stretch.state === "no_data") {
    return { ...base, value: NO_VALUE, placeholder: words.noDrink };
  }
  const elapsed = stretchParts(new Date(stretch.currentStretchStart), now);
  return {
    ...base,
    ...stretchFigure(elapsed, wording),
    comparison: recordLine(stretch, now, wording),
  };
}

export function measuredFigures(
  kpis: readonly KpiCardProps[],
): readonly KeyFigure[] {
  const figures = keyFigures(kpis);
  return MEASURED_FIGURE_AREAS.flatMap((area) =>
    figures.filter((figure) => figure.area === area),
  );
}
