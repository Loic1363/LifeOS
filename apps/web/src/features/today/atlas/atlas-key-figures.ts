import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import { stretchParts, type StretchParts } from "../../../data";
import type { AreaName } from "../../../style";
import type { KpiCardProps } from "../../../ui";
import { ALCOHOL_FREE_LABEL, NO_DRINK_LOGGED } from "../alcohol-free";
import { NO_VALUE } from "../day-kpis";
import { keyFigures, type KeyFigure } from "../source/source-hero";

export const MEASURED_FIGURE_AREAS: readonly AreaName[] = [
  "body",
  "sleep",
  "activity",
  "heart",
];

export const LONGEST_STRETCH_YET = "Your longest stretch yet";
export const TO_BEAT_THE_RECORD = "to beat your record";
export const UNDER_A_MINUTE = "Under a minute";

const MILLISECONDS_PER_MINUTE = 60_000;
const UNITS_IN_A_FIGURE = 2;

interface DurationUnit {
  readonly amount: number;
  readonly unit: string;
}

function unitsOf(parts: StretchParts): readonly DurationUnit[] {
  return [
    { amount: parts.months, unit: "mo" },
    { amount: parts.days, unit: "d" },
    { amount: parts.hours, unit: "h" },
    { amount: parts.minutes, unit: "min" },
  ];
}

function largestUnits(parts: StretchParts): readonly string[] {
  const units = unitsOf(parts);
  const first = units.findIndex((unit) => unit.amount > 0);
  const shown = first === -1 ? units.slice(-1) : units.slice(first);
  return shown.map(({ amount, unit }) => `${String(amount)} ${unit}`);
}

export function stretchFigure(parts: StretchParts): {
  readonly value: string;
  readonly unit?: string;
} {
  const units = largestUnits(parts).slice(0, UNITS_IN_A_FIGURE + 1);
  if (units.length <= 1) {
    return { value: units.join(" ") };
  }
  const value = units.slice(0, -1).join(" ");
  const last = units.at(-1);
  return last === undefined ? { value } : { value, unit: last };
}

export function shortDuration(parts: StretchParts): string {
  return largestUnits(parts).slice(0, UNITS_IN_A_FIGURE).join(" ");
}

function recordLine(
  stretch: Extract<AlcoholFreeStretchResponse, { state: "counting" }>,
  now: Date,
): string {
  const { start, end } = stretch.longestStretch;
  if (end === null) {
    return LONGEST_STRETCH_YET;
  }
  const record = new Date(end).getTime() - new Date(start).getTime();
  const current =
    now.getTime() - new Date(stretch.currentStretchStart).getTime();
  const remaining = record - current;
  if (remaining <= 0) {
    return LONGEST_STRETCH_YET;
  }
  if (remaining < MILLISECONDS_PER_MINUTE) {
    return `${UNDER_A_MINUTE} ${TO_BEAT_THE_RECORD}`;
  }
  const parts = stretchParts(now, new Date(now.getTime() + remaining));
  return `${shortDuration(parts)} ${TO_BEAT_THE_RECORD}`;
}

export function alcoholFreeFigure(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
): KpiCardProps {
  const base = { label: ALCOHOL_FREE_LABEL, marker: "drinks" as const };
  if (stretch === undefined) {
    return { ...base, value: NO_VALUE };
  }
  if (stretch.state === "no_data") {
    return { ...base, value: NO_VALUE, placeholder: NO_DRINK_LOGGED };
  }
  const elapsed = stretchParts(new Date(stretch.currentStretchStart), now);
  return {
    ...base,
    ...stretchFigure(elapsed),
    comparison: recordLine(stretch, now),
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
