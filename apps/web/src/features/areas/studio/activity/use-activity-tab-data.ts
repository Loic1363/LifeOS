import {
  INSIGHT_HISTORY_DAYS,
  type CalendarDateText,
  type ScoreResponse,
} from "@lifeos/contracts";
import { useMemo } from "react";
import {
  daysEndingOn,
  useDefaultDay,
  useGarminActivities,
  useGarminDays,
  useGoals,
  useRunningWeeks,
  useScore,
  weeksEndingOn,
} from "../../../../data";
import type { RetryableQuery } from "../../LoadFailure";
import type { ActivityTabData, RunningCriterion } from "./activity-tabs";

export const RUNNING_WEEKS_LOADED = 52;
export const RUN_DAYS_LOADED = 365;

export interface GarminTabLoad<Data> {
  readonly today: CalendarDateText | undefined;
  readonly data: Data | undefined;
  readonly recorded: boolean;
  readonly queries: readonly RetryableQuery[];
}

export function runningCriterionOf(
  score: ScoreResponse | undefined,
): RunningCriterion | null {
  const criterion = score?.pillars
    .find(({ key }) => key === "health")
    ?.criteria.find(({ key }) => key === "running");
  return criterion === undefined
    ? null
    : { points: criterion.points, maximum: criterion.maximum };
}

export function useActivityTabData(): GarminTabLoad<ActivityTabData> {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const days = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, INSIGHT_HISTORY_DAYS),
  );
  const weeks = useRunningWeeks(
    today === undefined
      ? undefined
      : weeksEndingOn(today, RUNNING_WEEKS_LOADED),
    today,
  );
  const runs = useGarminActivities(
    today === undefined ? undefined : daysEndingOn(today, RUN_DAYS_LOADED),
    true,
  );
  const goals = useGoals();
  const score = useScore();
  const goalsSettled = goals.data !== undefined || goals.isError;
  const scoreSettled = score.data !== undefined || score.isError;
  const goalKm = goals.data?.weeklyRunningKm ?? null;
  const scoreData = score.data;
  const data = useMemo((): ActivityTabData | undefined => {
    if (
      today === undefined ||
      days.data === undefined ||
      weeks.data === undefined ||
      runs.data === undefined ||
      !goalsSettled ||
      !scoreSettled
    ) {
      return undefined;
    }
    return {
      today,
      days: days.data.days,
      weeks: weeks.data.weeks,
      runs: runs.data.activities,
      goalKm,
      criterion: runningCriterionOf(scoreData),
    };
  }, [
    today,
    days.data,
    weeks.data,
    runs.data,
    goalsSettled,
    scoreSettled,
    goalKm,
    scoreData,
  ]);
  return {
    today,
    data,
    recorded:
      data !== undefined &&
      (data.days.some(({ steps }) => steps !== null) ||
        data.runs.length > 0 ||
        data.weeks.some(({ runs: count }) => count > 0)),
    queries: [defaultDay, days, weeks, runs, goals, score],
  };
}
