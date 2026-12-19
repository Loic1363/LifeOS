import type { Goals } from "../goals/goals.js";
import type { Language } from "../language/language.js";
import {
  type AdjustedSeries,
  adjustedSeries,
  compareDays,
  protectedLines,
} from "./adjusted-comparison.js";
import { betterSide } from "./better-direction.js";
import { type DailySeries, presentValues } from "./daily-values.js";
import { differenceTexts, sideAtMoment } from "./difference-wording.js";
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
import { delayText } from "./link-wording.js";
import {
  type LagDays,
  type ReadinessState,
  delayOf,
  hasAnyValue,
} from "./series-links.js";
import type { StatisticSeriesKey } from "./statistic-series.js";
import type { StatisticsPeriod } from "./statistics-period.js";
import {
  ADJUSTMENT_MINIMUM_DAYS,
  COMPARISON_MINIMUM_DAYS,
} from "./statistics-thresholds.js";
import { type SeriesSide, statisticsWordsOf } from "./statistics-words.js";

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
  language: Language,
): string {
  if (difference === null) {
    return "";
  }
  const { habits, goWith, withDifference } = statisticsWordsOf(language);
  const { name, plural } = habits[habit];
  const delay = delayOf({
    first: HABITS[habit].series,
    second: measure,
    lagDays: lagAfterHabit(habit),
  });
  return withDifference(
    goWith(
      name,
      plural,
      sideAtMoment(measure, difference, delayText(delay, language), language),
    ),
    differenceTexts(measure, difference, language).text,
  );
}

export function habitNotReady(language: Language): string {
  return statisticsWordsOf(language).habitNotReady(
    COMPARISON_MINIMUM_DAYS,
    ADJUSTMENT_MINIMUM_DAYS,
  );
}

function driversSentence(
  measure: StatisticSeriesKey,
  habits: readonly HabitComparison[],
  better: SeriesSide | null,
  language: Language,
): string {
  const { clearest, favorable, labelled, noHabitClear, unfavorable } =
    statisticsWordsOf(language);
  if (habits.every(({ difference }) => difference === null)) {
    return habitNotReady(language);
  }
  const clear = habits.filter(({ difference }) => difference?.clear === true);
  const higher = clear.find(({ difference }) => (difference?.value ?? 0) > 0);
  const lower = clear.find(({ difference }) => (difference?.value ?? 0) < 0);
  const said = (
    better === "low"
      ? [
          { label: favorable, line: lower },
          { label: unfavorable, line: higher },
        ]
      : [
          { label: favorable, line: higher },
          { label: unfavorable, line: lower },
        ]
  ).flatMap(({ label, line }) =>
    line === undefined
      ? []
      : [{ label, text: habitSentence(measure, line, language) }],
  );
  if (said.length === 0) {
    return noHabitClear;
  }
  return better === null
    ? clearest(said.map(({ text }) => text))
    : said.map(({ label, text }) => labelled(label, text)).join(" ");
}

export function driversOf(
  period: StatisticsPeriod,
  measure: StatisticSeriesKey,
  series: DailySeries,
  goals: Goals,
  language: Language,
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
      language,
    ),
    habits,
    skipped: HABIT_KEYS.filter((habit) => isHabitMeasuredWith(habit, measure)),
  };
}
