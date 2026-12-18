import type { Goals } from "../goals/goals.js";
import {
  type AdjustedSeries,
  adjustedSeries,
  compareDays,
  protectedLines,
} from "./adjusted-comparison.js";
import { betterSide } from "./better-direction.js";
import { type DailySeries, presentValues } from "./daily-values.js";
import { differenceTexts, listed, sideAtMoment } from "./difference-wording.js";
import {
  type GroupComparison,
  inOrderOfSize,
  readingState,
} from "./group-comparison.js";
import {
  HABITS,
  HABIT_KEYS,
  type HabitDays,
  type HabitKey,
  habitDays,
  isHabitMeasuredWith,
  lagAfterHabit,
} from "./habits.js";
import { DELAY_TEXTS } from "./link-wording.js";
import {
  type LagDays,
  type ReadinessState,
  delayOf,
  hasAnyValue,
} from "./series-links.js";
import type { SeriesSide } from "./series-wording.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  ADJUSTMENT_MINIMUM_DAYS,
  COMPARISON_MINIMUM_DAYS,
} from "./statistics-thresholds.js";

export interface HabitComparison extends GroupComparison {
  readonly habit: HabitKey;
}

export interface Drivers {
  readonly measure: StatisticSeriesKey;
  readonly state: ReadinessState;
  readonly sentence: string;
  readonly habits: readonly HabitComparison[];
  readonly skipped: readonly HabitKey[];
}

function positionsAfter(
  held: boolean,
  days: HabitDays,
  lagDays: LagDays,
): readonly number[] {
  return days.flatMap((holds, position) =>
    holds === held ? [position + lagDays] : [],
  );
}

function compareHabit(
  habit: HabitKey,
  measure: AdjustedSeries,
  series: DailySeries,
) {
  const days = habitDays(habit, series);
  const lagDays = lagAfterHabit(habit);
  return {
    habit,
    ...compareDays(
      measure,
      positionsAfter(true, days, lagDays),
      positionsAfter(false, days, lagDays),
    ),
  };
}

function compareHabits(
  period: StatisticsPeriod,
  measure: StatisticSeriesKey,
  series: DailySeries,
): readonly HabitComparison[] {
  const adjusted = adjustedSeries(period, series[measure]);
  const compared = HABIT_KEYS.filter(
    (habit) => !isHabitMeasuredWith(habit, measure),
  ).map((habit) => compareHabit(habit, adjusted, series));
  return protectedLines(compared);
}

export function habitSentence(
  measure: StatisticSeriesKey,
  { habit, difference }: Pick<HabitComparison, "habit" | "difference">,
): string {
  if (difference === null) {
    return "";
  }
  const { name, plural, series } = HABITS[habit];
  const delay = delayOf({
    first: series,
    second: measure,
    lagDays: lagAfterHabit(habit),
  });
  return `${name} ${plural ? "go" : "goes"} with ${sideAtMoment(measure, difference, DELAY_TEXTS[delay])} (${differenceTexts(measure, difference).text})`;
}

export const NO_HABIT_READY = `Nothing is clear yet. A habit is compared once it has ${String(COMPARISON_MINIMUM_DAYS)} days with it and ${String(COMPARISON_MINIMUM_DAYS)} days without it, and the measure ${String(ADJUSTMENT_MINIMUM_DAYS)} days with a value.`;
export const NO_HABIT_CLEAR =
  "Nothing is clear yet: no habit goes with a reliable difference.";

function driversSentence(
  measure: StatisticSeriesKey,
  habits: readonly HabitComparison[],
  better: SeriesSide | null,
): string {
  if (habits.every(({ difference }) => difference === null)) {
    return NO_HABIT_READY;
  }
  const clear = habits.filter(({ difference }) => difference?.clear === true);
  const higher = clear.find(({ difference }) => (difference?.value ?? 0) > 0);
  const lower = clear.find(({ difference }) => (difference?.value ?? 0) < 0);
  const said = (
    better === "low"
      ? [
          { label: "Favorable", line: lower },
          { label: "Unfavorable", line: higher },
        ]
      : [
          { label: "Favorable", line: higher },
          { label: "Unfavorable", line: lower },
        ]
  ).flatMap(({ label, line }) =>
    line === undefined ? [] : [{ label, text: habitSentence(measure, line) }],
  );
  if (said.length === 0) {
    return NO_HABIT_CLEAR;
  }
  return better === null
    ? `Clearest: ${listed(said.map(({ text }) => text))}.`
    : said.map(({ label, text }) => `${label}: ${text}.`).join(" ");
}

export function driversOf(
  period: StatisticsPeriod,
  measure: StatisticSeriesKey,
  series: DailySeries,
  goals: Goals,
): Drivers {
  const habits = inOrderOfSize(
    compareHabits(period, measure, series),
    ({ difference }) => Math.abs(difference?.value ?? 0),
  );
  return {
    measure,
    state: readingState(
      hasAnyValue(series),
      habits.map(({ difference }) => difference),
    ),
    sentence: driversSentence(
      measure,
      habits,
      betterSide(measure, goals, presentValues(series[measure]).at(-1) ?? null),
    ),
    habits,
    skipped: HABIT_KEYS.filter((habit) => isHabitMeasuredWith(habit, measure)),
  };
}
