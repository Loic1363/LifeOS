import {
  INSIGHT_HISTORY_DAYS,
  INSIGHT_HISTORY_WEEKS,
  type CalendarDateText,
} from "@lifeos/contracts";
import { useMemo } from "react";
import {
  daysEndingOn,
  useDaySummaries,
  useWeekRange,
  weeksEndingOn,
} from "../../../data";
import type { RetryableQuery } from "../LoadFailure";
import {
  drinksAveragesOf,
  NO_DRINKS_AVERAGES,
  type DrinksAverages,
} from "./recent-averages";

export interface Averages<Values> {
  readonly averages: Values;
  readonly averageQueries: readonly RetryableQuery[];
}

export function useDrinksAverages(
  today: CalendarDateText | undefined,
): Averages<DrinksAverages> {
  const weeks = useWeekRange(
    today === undefined
      ? undefined
      : weeksEndingOn(today, INSIGHT_HISTORY_WEEKS),
  );
  const days = useDaySummaries(
    today === undefined ? undefined : daysEndingOn(today, INSIGHT_HISTORY_DAYS),
  );
  const averages = useMemo(
    () =>
      today === undefined
        ? NO_DRINKS_AVERAGES
        : drinksAveragesOf(
            weeks.data?.weeks ?? [],
            days.data?.days ?? [],
            today,
          ),
    [weeks.data, days.data, today],
  );
  return { averages, averageQueries: [weeks, days] };
}
