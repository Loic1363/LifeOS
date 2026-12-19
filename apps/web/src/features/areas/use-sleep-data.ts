import type {
  AreaInsightsResponse,
  CalendarDateText,
  GarminDay,
  Language,
} from "@lifeos/contracts";
import {
  daysEndingOn,
  useAreaInsights,
  useDefaultDay,
  useGarminDays,
} from "../../data";
import type { RetryableQuery } from "./LoadFailure";
import { SLEEP_NIGHTS } from "./sleep-view";

export interface SleepData {
  readonly today: CalendarDateText | undefined;
  readonly days: readonly GarminDay[] | undefined;
  readonly insights: AreaInsightsResponse | undefined;
  readonly queries: readonly RetryableQuery[];
}

export function useSleepData(language: Language): SleepData {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, SLEEP_NIGHTS),
  );
  const insights = useAreaInsights("sleep", today, language);
  return {
    today,
    days: days.data?.days,
    insights: insights.data,
    queries: [defaultDay, days],
  };
}
