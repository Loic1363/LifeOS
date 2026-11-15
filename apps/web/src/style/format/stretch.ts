import { formatDayMonth, formatDayMonthYear } from "./date-time";

export type StretchUnit = "mo" | "d" | "h" | "min" | "s";

export interface StretchDuration {
  readonly months: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

export interface StretchSlot {
  readonly value: string;
  readonly unit: StretchUnit;
}

const SLOTS_SHOWN = 3;
const LARGEST_UNITS_OF_RECORD = 2;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

function slotsFromLargest(duration: StretchDuration): readonly StretchSlot[] {
  return [
    { value: String(duration.months), unit: "mo" },
    { value: String(duration.days), unit: "d" },
    { value: String(duration.hours), unit: "h" },
    { value: twoDigits(duration.minutes), unit: "min" },
    { value: twoDigits(duration.seconds), unit: "s" },
  ];
}

function firstUnitShown(duration: StretchDuration): number {
  if (duration.months > 0) {
    return 0;
  }
  return duration.days > 0 ? 1 : 2;
}

export function stretchSlots(
  duration: StretchDuration,
): readonly StretchSlot[] {
  const first = firstUnitShown(duration);
  return slotsFromLargest(duration).slice(first, first + SLOTS_SHOWN);
}

function slotsText(slots: readonly StretchSlot[]): string {
  return slots.map(({ value, unit }) => `${value} ${unit}`).join(" ");
}

export function formatStretch(duration: StretchDuration): string {
  return slotsText(stretchSlots(duration));
}

export function formatLongestStretch(duration: StretchDuration): string {
  return slotsText(stretchSlots(duration).slice(0, LARGEST_UNITS_OF_RECORD));
}

function dayMonth(date: Date, currentYear: number): string {
  return date.getFullYear() === currentYear
    ? formatDayMonth(date)
    : formatDayMonthYear(date);
}

export function formatStretchDates(
  start: Date,
  end: Date | null,
  currentYear: number,
): string {
  if (end === null) {
    return `since ${dayMonth(start, currentYear)}`;
  }
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();
  const from = sameMonth
    ? String(start.getDate())
    : dayMonth(start, currentYear);
  return `${from} to ${dayMonth(end, currentYear)}`;
}
