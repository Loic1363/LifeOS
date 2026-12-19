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
import { SERIES_IN_ORDER, seriesLabel } from "./series-catalogue";
import type { Wording } from "../../style";

export interface Choice<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

function seriesChoice<Key extends StatisticsSeriesKey>(
  key: Key,
  wording: Wording,
): Choice<Key> {
  return { value: key, label: seriesLabel(key, wording) };
}

export function measureChoices(
  wording: Wording,
): readonly Choice<StatisticsSeriesKey>[] {
  return SERIES_IN_ORDER.map((key) => seriesChoice(key, wording));
}

export function bestDayChoices(
  wording: Wording,
): readonly Choice<StatisticsBestDayMeasure>[] {
  return STATISTICS_BEST_DAY_MEASURES.map((key) => seriesChoice(key, wording));
}

export function triggerChoices({
  messages,
}: Wording): readonly Choice<StatisticsHabit>[] {
  return STATISTICS_HABITS.map((habit) => ({
    value: habit,
    label: messages.statistics.habits[habit],
  }));
}

export function outcomeChoices(
  chosen: readonly StatisticsSeriesKey[],
  kept: StatisticsSeriesKey | null,
  wording: Wording,
): readonly Choice<StatisticsSeriesKey>[] {
  return measureChoices(wording).filter(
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
