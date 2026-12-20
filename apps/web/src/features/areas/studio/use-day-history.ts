import {
  INSIGHT_HISTORY_DAYS,
  type CalendarDateText,
  type DaySummary,
} from "@lifeos/contracts";
import { useMemo } from "react";
import {
  daysEndingOn,
  daysSince,
  useDaySummaries,
  useFreshStart,
  useStatisticsStart,
} from "../../../data";
import type { RetryableQuery } from "../LoadFailure";

export interface DayHistory {
  readonly history: readonly DaySummary[] | undefined;
  readonly historyQueries: readonly RetryableQuery[];
}

export function useDayHistory(today: CalendarDateText | undefined): DayHistory {
  const days = useDaySummaries(
    today === undefined ? undefined : daysEndingOn(today, INSIGHT_HISTORY_DAYS),
  );
  const start = useStatisticsStart();
  const drinksStart = useFreshStart().data?.categoryStarts.drinks;
  const shown = days.data?.days;
  const from = start.data?.from;
  const history = useMemo(
    () =>
      shown === undefined || from === undefined
        ? undefined
        : daysSince(daysSince(shown, from), drinksStart),
    [shown, from, drinksStart],
  );
  return { history, historyQueries: [start] };
}
