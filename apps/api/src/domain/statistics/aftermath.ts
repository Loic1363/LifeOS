import type { DailySeries, DailyValues } from "./daily-values.js";
import {
  type Difference,
  type GroupAverage,
  compareGroups,
  groupAverage,
  readingState,
  sizeAgainst,
  usualSpread,
} from "./group-comparison.js";
import {
  type HabitDays,
  type HabitKey,
  habitDays,
  isHabitMeasuredWith,
  lagAfterHabit,
} from "./habits.js";
import { type ReadinessState, hasAnyValue } from "./series-links.js";
import {
  STATISTIC_SERIES,
  type StatisticSeriesKey,
} from "./statistic-series.js";
import {
  AFTERMATH_CALM_DAYS_BEFORE,
  AFTERMATH_DAYS,
} from "./statistics-thresholds.js";

export const DAY_MOMENTS = [
  "the trigger day",
  "the next day",
  "the day after",
  "the third day",
] as const;
export const NIGHT_MOMENTS = [
  "the night that follows",
  "the second night",
  "the third night",
  "the fourth night",
] as const;

export interface AftermathCell {
  readonly momentText: string;
  readonly after: GroupAverage;
  readonly difference: Difference | null;
  readonly strength: number;
}

export interface AftermathRow {
  readonly outcome: StatisticSeriesKey;
  readonly measuredTogether: boolean;
  readonly baseline: GroupAverage;
  readonly cells: readonly AftermathCell[];
}

export interface Aftermath {
  readonly trigger: HabitKey;
  readonly triggerDays: number;
  readonly state: ReadinessState;
  readonly rows: readonly AftermathRow[];
}

const DAYS_AFTER = Array.from({ length: AFTERMATH_DAYS }, (_, day) => day);

function isFreeOver(
  trigger: HabitDays,
  from: number,
  through: number,
): boolean {
  for (let position = from; position <= through; position += 1) {
    if (trigger[position] !== false) {
      return false;
    }
  }
  return true;
}

export function positionsAfter(
  trigger: HabitDays,
  daysAfter: number,
): readonly number[] {
  return trigger.flatMap((held, position) =>
    held === true && isFreeOver(trigger, position + 1, position + daysAfter)
      ? [position + daysAfter]
      : [],
  );
}

export function baselinePositions(trigger: HabitDays): readonly number[] {
  return trigger.flatMap((_, position) =>
    isFreeOver(trigger, position - AFTERMATH_CALM_DAYS_BEFORE, position)
      ? [position]
      : [],
  );
}

function valuesAt(
  positions: readonly number[],
  values: DailyValues,
  shiftedBy: number,
): readonly number[] {
  return positions.flatMap((position) => {
    const value = values[position + shiftedBy] ?? null;
    return value === null ? [] : [value];
  });
}

function rowOf(
  outcome: StatisticSeriesKey,
  trigger: HabitKey,
  days: HabitDays,
  series: DailySeries,
): AftermathRow {
  const values = series[outcome];
  if (isHabitMeasuredWith(trigger, outcome)) {
    return {
      outcome,
      measuredTogether: true,
      baseline: groupAverage([]),
      cells: [],
    };
  }
  const isNight = STATISTIC_SERIES[outcome].ofTheNight;
  const shiftedBy = isNight ? lagAfterHabit(trigger) : 0;
  const moments = isNight ? NIGHT_MOMENTS : DAY_MOMENTS;
  const usual = valuesAt(baselinePositions(days), values, shiftedBy);
  const spread = usualSpread(values);
  return {
    outcome,
    measuredTogether: false,
    baseline: groupAverage(usual),
    cells: DAYS_AFTER.map((daysAfter) => {
      const { one, difference } = compareGroups(
        valuesAt(positionsAfter(days, daysAfter), values, shiftedBy),
        usual,
      );
      return {
        momentText: moments[daysAfter] ?? "",
        after: one,
        difference,
        strength:
          difference?.clear === true
            ? Math.min(1, sizeAgainst(difference, spread))
            : 0,
      };
    }),
  };
}

export function aftermathOf(
  trigger: HabitKey,
  outcomes: readonly StatisticSeriesKey[],
  series: DailySeries,
): Aftermath {
  const days = habitDays(trigger, series);
  const rows = outcomes.map((outcome) => rowOf(outcome, trigger, days, series));
  return {
    trigger,
    triggerDays: days.filter((held) => held === true).length,
    state: readingState(
      hasAnyValue(series),
      rows.flatMap(({ cells }) => cells.map(({ difference }) => difference)),
    ),
    rows,
  };
}
