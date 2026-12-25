import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  DayInput,
  DayRangeResponse,
  DayResponse,
  DefaultDayResponse,
  DrinkStatisticsResponse,
  GoalsInput,
  GoalsResponse,
  IsoWeekText,
  PeopleResponse,
  PeopleSeenResponse,
  RecordsResponse,
  ScoreHistoryResponse,
  ScoreResponse,
  SocialResponse,
  StreakResponse,
  WeekProgressResponse,
  WeekRangeResponse,
  WeeklyTargetsResponse,
  WeightPlanResponse,
  WeightsResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useCallback } from "react";
import {
  fetchAlcoholFreeStretch,
  fetchDay,
  fetchDaySummaries,
  fetchDefaultDay,
  fetchDrinkStatistics,
  fetchGoals,
  fetchPeople,
  fetchPeopleSeen,
  fetchRecords,
  fetchScore,
  fetchScoreHistory,
  fetchSocial,
  fetchStreak,
  fetchWeekProgress,
  fetchWeekRange,
  fetchWeeklyTargets,
  fetchWeightPlan,
  fetchWeights,
  putDay,
  putGoals,
  type DayRange,
  type WeekRange,
} from "../endpoints/endpoints";
import { queryKeys } from "./query-keys";
import { applySavedDay } from "./saved-day";
import { applySavedGoals } from "./saved-goals";

export type ServerState<Data> = UseQueryResult<Data>;

export function useDefaultDay(): ServerState<DefaultDayResponse> {
  return useQuery({
    queryKey: queryKeys.defaultDay,
    queryFn: fetchDefaultDay,
    refetchOnWindowFocus: true,
  });
}

export function useDay(
  date: CalendarDateText | undefined,
): ServerState<DayResponse> {
  return useQuery({
    queryKey: queryKeys.day(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchDay(date),
  });
}

export function useDaySummaries(
  range: DayRange | undefined,
): ServerState<DayRangeResponse> {
  return useQuery({
    queryKey: queryKeys.daySummaries(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchDaySummaries(range),
  });
}

export function useStreak(): ServerState<StreakResponse> {
  return useQuery({ queryKey: queryKeys.streak, queryFn: fetchStreak });
}

export function useRecords(): ServerState<RecordsResponse> {
  return useQuery({ queryKey: queryKeys.records, queryFn: fetchRecords });
}

export function useAlcoholFreeStretch(): ServerState<AlcoholFreeStretchResponse> {
  return useQuery({
    queryKey: queryKeys.alcoholFreeStretch,
    queryFn: fetchAlcoholFreeStretch,
  });
}

export function useScore(): ServerState<ScoreResponse> {
  return useQuery({ queryKey: queryKeys.score, queryFn: fetchScore });
}

export function useScoreHistory(
  range: DayRange | undefined,
): ServerState<ScoreHistoryResponse> {
  return useQuery({
    queryKey: queryKeys.scoreHistory(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchScoreHistory(range),
  });
}

export function usePeople(): ServerState<PeopleResponse> {
  return useQuery({ queryKey: queryKeys.people, queryFn: fetchPeople });
}

export function usePeopleSeen(
  date?: CalendarDateText,
): ServerState<PeopleSeenResponse> {
  return useQuery({
    queryKey: queryKeys.peopleSeen(date),
    queryFn: () => fetchPeopleSeen(date),
  });
}

export function useSocial(
  date?: CalendarDateText,
): ServerState<SocialResponse> {
  return useQuery({
    queryKey: queryKeys.social(date),
    queryFn: () => fetchSocial(date),
  });
}

export function useGoals(): ServerState<GoalsResponse> {
  return useQuery({ queryKey: queryKeys.goals, queryFn: fetchGoals });
}

export function useWeekProgress(
  isoWeek: IsoWeekText | undefined,
  through?: CalendarDateText,
): ServerState<WeekProgressResponse> {
  return useQuery({
    queryKey: queryKeys.week(isoWeek ?? "", through),
    queryFn:
      isoWeek === undefined
        ? skipToken
        : () => fetchWeekProgress(isoWeek, through),
  });
}

export function useWeeklyTargets(
  isoWeek: IsoWeekText | undefined,
  through?: CalendarDateText,
): ServerState<WeeklyTargetsResponse> {
  return useQuery({
    queryKey: queryKeys.weeklyTargets(isoWeek ?? "", through),
    queryFn:
      isoWeek === undefined
        ? skipToken
        : () => fetchWeeklyTargets(isoWeek, through),
  });
}

export function useWeekRange(
  range: WeekRange | undefined,
): ServerState<WeekRangeResponse> {
  return useQuery({
    queryKey: queryKeys.weekRange(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchWeekRange(range),
  });
}

export function useWeights(
  range: DayRange | undefined,
): ServerState<WeightsResponse> {
  return useQuery({
    queryKey: queryKeys.weights(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchWeights(range),
  });
}

export function useWeightPlan(): ServerState<WeightPlanResponse> {
  return useQuery({ queryKey: queryKeys.weightPlan, queryFn: fetchWeightPlan });
}

export function useDrinkStatistics(
  date: CalendarDateText | undefined,
): ServerState<DrinkStatisticsResponse> {
  return useQuery({
    queryKey: queryKeys.drinkStatistics(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchDrinkStatistics(date),
  });
}

export type SaveDay = (
  date: CalendarDateText,
  input: DayInput,
) => Promise<DayResponse>;

export function useSaveDay(): SaveDay {
  const client = useQueryClient();
  return useCallback(
    async (date, input) => {
      const saved = await putDay(date, input);
      await applySavedDay(client, saved);
      return saved;
    },
    [client],
  );
}

export type SaveGoals = (input: GoalsInput) => Promise<GoalsResponse>;

export function useSaveGoals(): SaveGoals {
  const client = useQueryClient();
  return useCallback(
    async (input) => {
      const saved = await putGoals(input);
      await applySavedGoals(client, saved);
      return saved;
    },
    [client],
  );
}
