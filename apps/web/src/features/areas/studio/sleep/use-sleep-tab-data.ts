import {
  INSIGHT_HISTORY_DAYS,
  type CalendarDateText,
  type GarminDay,
  type Language,
} from "@lifeos/contracts";
import { useMemo } from "react";
import {
  addDays,
  daysEndingOn,
  useDayMarks,
  useGarminDays,
  useGoals,
} from "../../../../data";
import { lastDays } from "../../garmin-view";
import type { RetryableQuery } from "../../LoadFailure";
import { SLEEP_NIGHTS } from "../../sleep-view";
import { useSleepData } from "../../use-sleep-data";
import { NO_SLEEP_AVERAGES, sleepAveragesOf } from "../recent-averages";
import {
  NO_SLEEP_GOALS,
  type SleepGoals,
  type SleepTabData,
} from "./sleep-tabs";

const NO_NIGHTS: readonly GarminDay[] = [];

export function dayMarksRangeOf(today: CalendarDateText): {
  from: CalendarDateText;
  to: CalendarDateText;
} {
  return {
    from: addDays(today, -INSIGHT_HISTORY_DAYS),
    to: addDays(today, -1),
  };
}

export interface SleepTabLoad {
  readonly today: CalendarDateText | undefined;
  readonly data: Omit<SleepTabData, "chosen" | "today"> | undefined;
  readonly recorded: boolean;
  readonly queries: readonly RetryableQuery[];
  readonly loading: boolean;
}

export function useSleepTabData(language: Language): SleepTabLoad {
  const { today, days, insights, queries } = useSleepData(language);
  const longer = useGarminDays(
    today === undefined ? undefined : daysEndingOn(today, INSIGHT_HISTORY_DAYS),
  );
  const goals = useGoals().data;
  const marks = useDayMarks(
    today === undefined ? undefined : dayMarksRangeOf(today),
  );
  const history = longer.data?.days;
  const dayMarks = marks.data?.days;
  const nights = useMemo(
    () => lastDays(days ?? NO_NIGHTS, SLEEP_NIGHTS),
    [days],
  );
  const averages = useMemo(
    () =>
      history === undefined ? NO_SLEEP_AVERAGES : sleepAveragesOf(history),
    [history],
  );
  const sleepGoals: SleepGoals =
    goals === undefined
      ? NO_SLEEP_GOALS
      : {
          nightlySleepMinutes: goals.nightlySleepMinutes,
          bedtime: goals.bedtime,
        };
  const loading =
    today === undefined ||
    days === undefined ||
    history === undefined ||
    dayMarks === undefined;
  return {
    today,
    data: loading
      ? undefined
      : {
          nights,
          history,
          averages,
          insights,
          goals: sleepGoals,
          dayMarks,
        },
    recorded: nights.some(({ sleep }) => sleep !== null),
    queries: [...queries, longer, marks],
    loading,
  };
}
