import { ENGLISH, type FormatContext } from "./format-context";
import { dateTimeFormats } from "./date-time";

export interface StretchDuration {
  readonly months: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

export interface StretchSlot {
  readonly value: string;
  readonly unit: string;
}

const SLOTS_SHOWN = 3;
const LARGEST_UNITS_OF_RECORD = 2;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

function firstUnitShown(duration: StretchDuration): number {
  if (duration.months > 0) {
    return 0;
  }
  return duration.days > 0 ? 1 : 2;
}

export function stretchFormats(context: FormatContext) {
  const { tools, words, dates } = context;
  const { units } = words.stretch;
  const { formatDayMonth, formatDayMonthYear } = dateTimeFormats(context);

  function slotsFromLargest(duration: StretchDuration): readonly StretchSlot[] {
    return [
      { value: String(duration.months), unit: units.months },
      { value: String(duration.days), unit: units.days },
      { value: String(duration.hours), unit: units.hours },
      { value: twoDigits(duration.minutes), unit: units.minutes },
      { value: twoDigits(duration.seconds), unit: units.seconds },
    ];
  }

  function stretchSlots(duration: StretchDuration): readonly StretchSlot[] {
    const first = firstUnitShown(duration);
    return slotsFromLargest(duration).slice(first, first + SLOTS_SHOWN);
  }

  function slotsText(slots: readonly StretchSlot[]): string {
    return slots
      .map(({ value, unit }) => `${value}${tools.unitSpace}${unit}`)
      .join(tools.unitSpace);
  }

  function formatStretch(duration: StretchDuration): string {
    return slotsText(stretchSlots(duration));
  }

  function formatLongestStretch(duration: StretchDuration): string {
    return slotsText(stretchSlots(duration).slice(0, LARGEST_UNITS_OF_RECORD));
  }

  function dayMonth(date: Date, currentYear: number): string {
    return date.getFullYear() === currentYear
      ? formatDayMonth(date)
      : formatDayMonthYear(date);
  }

  function formatStretchDates(
    start: Date,
    end: Date | null,
    currentYear: number,
  ): string {
    if (end === null) {
      return words.stretch.since(dayMonth(start, currentYear));
    }
    const sameMonth =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth();
    const from = sameMonth
      ? dates.dayOfMonth(start)
      : dayMonth(start, currentYear);
    return words.span(from, dayMonth(end, currentYear));
  }

  return {
    stretchSlots,
    formatStretch,
    formatLongestStretch,
    formatStretchDates,
  };
}

export const {
  stretchSlots,
  formatStretch,
  formatLongestStretch,
  formatStretchDates,
} = stretchFormats(ENGLISH);
