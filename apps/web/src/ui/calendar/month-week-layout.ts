import type { MonthBar, MonthLine, MonthWeek } from "./calendar-types";

export interface BarSegment {
  readonly bar: MonthBar;
  readonly column: number;
  readonly span: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

export interface PlacedLine {
  readonly line: MonthLine;
  readonly slot: number;
}

export interface DayLayout {
  readonly lines: readonly PlacedLine[];
  readonly more: number;
  readonly moreSlot: number;
}

export interface MonthWeekLayout {
  readonly segments: readonly BarSegment[];
  readonly days: readonly DayLayout[];
}

interface DayPlan extends DayLayout {
  readonly shownSlots: number;
}

function lastColumnOf(bar: MonthBar): number {
  return bar.column + bar.span - 1;
}

function covers(bar: MonthBar, column: number): boolean {
  return bar.column <= column && column <= lastColumnOf(bar);
}

function freeSlots(taken: ReadonlySet<number>, count: number): number[] {
  const slots: number[] = [];
  for (let slot = 0; slots.length < count; slot += 1) {
    if (!taken.has(slot)) {
      slots.push(slot);
    }
  }
  return slots;
}

function planDay(
  bars: readonly MonthBar[],
  lines: readonly MonthLine[],
  capacity: number,
): DayPlan {
  const lanes = new Set(bars.map((bar) => bar.lane));
  const slots = freeSlots(lanes, lines.length);
  const placed = lines.map((line, index) => ({
    line,
    slot: slots[index] ?? index,
  }));
  const needed = Math.max(0, ...[...lanes, ...slots].map((slot) => slot + 1));
  if (needed <= capacity) {
    return { lines: placed, more: 0, moreSlot: capacity, shownSlots: capacity };
  }
  const shownSlots = Math.max(0, capacity - 1);
  const shown = placed.filter(({ slot }) => slot < shownSlots);
  const hiddenBars = bars.filter((bar) => bar.lane >= shownSlots).length;
  return {
    lines: shown,
    more: hiddenBars + placed.length - shown.length,
    moreSlot: shownSlots,
    shownSlots,
  };
}

function segmentsOf(bar: MonthBar, plans: readonly DayPlan[]): BarSegment[] {
  const segments: BarSegment[] = [];
  let start: number | null = null;
  const close = (end: number): void => {
    if (start !== null) {
      segments.push({
        bar,
        column: start,
        span: end - start + 1,
        continuesBefore: start > bar.column || bar.continuesBefore,
        continuesAfter: end < lastColumnOf(bar) || bar.continuesAfter,
      });
      start = null;
    }
  };
  for (let column = bar.column; column <= lastColumnOf(bar); column += 1) {
    const shown = bar.lane < (plans[column]?.shownSlots ?? 0);
    if (shown) {
      start ??= column;
    } else {
      close(column - 1);
    }
  }
  close(lastColumnOf(bar));
  return segments;
}

export function monthWeekLayout(
  week: MonthWeek,
  capacity: number,
): MonthWeekLayout {
  const plans = week.cells.map((cell, column) =>
    planDay(
      week.bars.filter((bar) => covers(bar, column)),
      cell.lines,
      capacity,
    ),
  );
  return {
    segments: week.bars.flatMap((bar) => segmentsOf(bar, plans)),
    days: plans.map(({ lines, more, moreSlot }) => ({ lines, more, moreSlot })),
  };
}

export function dayTones(
  week: MonthWeek,
  column: number,
): readonly MonthBar["tone"][] {
  return [
    ...week.bars.filter((bar) => covers(bar, column)).map((bar) => bar.tone),
    ...(week.cells[column]?.lines ?? []).map((line) => line.tone),
  ];
}
