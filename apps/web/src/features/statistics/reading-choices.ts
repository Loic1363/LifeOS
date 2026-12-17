import {
  STATISTICS_AFTERMATH_MOST_OUTCOMES,
  STATISTICS_BEST_DAY_MEASURES,
  STATISTICS_DEFAULT_BEST_DAY_MEASURE,
  STATISTICS_DEFAULT_MEASURE,
  STATISTICS_DEFAULT_OUTCOMES,
  STATISTICS_DEFAULT_TRIGGER,
  STATISTICS_HABITS,
  type StatisticsBestDayMeasure,
  type StatisticsHabit,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { SERIES_IN_ORDER, SERIES_LABELS } from "./series-catalogue";

export const HABIT_LABELS: Readonly<Record<StatisticsHabit, string>> = {
  anyAlcoholicDrink: "Any alcoholic drink",
  severalAlcoholicDrinks: "3 or more alcoholic drinks",
  severalCoffees: "2 or more coffees",
  manySteps: "10,000 steps or more",
  run: "A run",
  gymSession: "A gym session",
  outing: "An outing",
  englishTime: "English time",
  pagesRead: "Pages read",
  shortNight: "A night under 6 hours",
};

export interface Choice<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

function seriesChoice<Key extends StatisticsSeriesKey>(key: Key): Choice<Key> {
  return { value: key, label: SERIES_LABELS[key] };
}

export const MEASURE_CHOICES: readonly Choice<StatisticsSeriesKey>[] =
  SERIES_IN_ORDER.map(seriesChoice);

export const BEST_DAY_CHOICES: readonly Choice<StatisticsBestDayMeasure>[] =
  STATISTICS_BEST_DAY_MEASURES.map(seriesChoice);

export const TRIGGER_CHOICES: readonly Choice<StatisticsHabit>[] =
  STATISTICS_HABITS.map((habit) => ({
    value: habit,
    label: HABIT_LABELS[habit],
  }));

export function outcomeChoices(
  chosen: readonly StatisticsSeriesKey[],
  kept: StatisticsSeriesKey | null,
): readonly Choice<StatisticsSeriesKey>[] {
  return MEASURE_CHOICES.filter(
    ({ value }) => value === kept || !chosen.includes(value),
  );
}

export function driversMeasureOf(text: string | null): StatisticsSeriesKey {
  return (
    SERIES_IN_ORDER.find((key) => key === text) ?? STATISTICS_DEFAULT_MEASURE
  );
}

export function bestDayMeasureOf(
  text: string | null,
): StatisticsBestDayMeasure {
  return (
    STATISTICS_BEST_DAY_MEASURES.find((key) => key === text) ??
    STATISTICS_DEFAULT_BEST_DAY_MEASURE
  );
}

export function triggerOf(text: string | null): StatisticsHabit {
  return (
    STATISTICS_HABITS.find((habit) => habit === text) ??
    STATISTICS_DEFAULT_TRIGGER
  );
}

export function outcomesOf(
  text: string | null,
): readonly StatisticsSeriesKey[] {
  const named = [...new Set(text?.split(",") ?? [])].flatMap(
    (name) => SERIES_IN_ORDER.find((key) => key === name) ?? [],
  );
  return named.length === 0
    ? STATISTICS_DEFAULT_OUTCOMES
    : named.slice(0, STATISTICS_AFTERMATH_MOST_OUTCOMES);
}
