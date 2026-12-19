import { timeMonday, timeMonth } from "d3-time";
import type { Wording } from "../../style";

export const SLOT_STEPS = ["day", "week", "month"] as const;

export type SlotStep = (typeof SLOT_STEPS)[number];

export interface DaySlot {
  readonly first: number;
  readonly count: number;
  readonly from: Date;
  readonly to: Date;
}

const SLOT_STARTS: Readonly<Record<SlotStep, (day: Date) => Date>> = {
  day: (day) => day,
  week: (day) => timeMonday.floor(day),
  month: (day) => timeMonth.floor(day),
};

const JANUARY = 0;

export function slotsOf(
  days: readonly Date[],
  step: SlotStep,
): readonly DaySlot[] {
  const slots: DaySlot[] = [];
  let latestStart: number | null = null;
  days.forEach((day, index) => {
    const start = SLOT_STARTS[step](day).getTime();
    const latest = slots.at(-1);
    if (latest === undefined || start !== latestStart) {
      slots.push({ first: index, count: 1, from: day, to: day });
      latestStart = start;
    } else {
      slots[slots.length - 1] = {
        ...latest,
        count: latest.count + 1,
        to: day,
      };
    }
  });
  return slots;
}

export function averagesOver(
  values: readonly (number | null)[],
  slots: readonly DaySlot[],
): readonly (number | null)[] {
  return slots.map(({ first, count }) => {
    const known = values
      .slice(first, first + count)
      .filter((value) => value !== null);
    return known.length * 2 < count || known.length === 0
      ? null
      : known.reduce((sum, value) => sum + value, 0) / known.length;
  });
}

export function slotHeading(
  { from, to }: DaySlot,
  step: SlotStep,
  wording: Wording,
): string {
  const { formatDayRange, formatLongDate, formatMonthYear } = wording.formats;
  const words = wording.messages.charts;
  switch (step) {
    case "day":
      return formatLongDate(from);
    case "week":
      return `${formatDayRange(from, to)}, ${words.dailyAverage}`;
    case "month":
      return `${formatMonthYear(from)}, ${words.dailyAverage}`;
  }
}

export function slotLabel(
  { from }: DaySlot,
  step: SlotStep,
  isFirstLabel: boolean,
  wording: Wording,
): string {
  const { formatDayMonth, formatMonth, formatMonthYear } = wording.formats;
  if (step !== "month") {
    return formatDayMonth(from);
  }
  return isFirstLabel || from.getMonth() === JANUARY
    ? formatMonthYear(from)
    : formatMonth(from);
}
