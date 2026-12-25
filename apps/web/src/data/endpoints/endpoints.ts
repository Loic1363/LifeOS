import {
  alcoholFreeStretchResponseSchema,
  dayRangeResponseSchema,
  dayResponseSchema,
  defaultDayResponseSchema,
  drinkStatisticsResponseSchema,
  goalsSchema,
  peopleResponseSchema,
  peopleSeenResponseSchema,
  socialResponseSchema,
  recordsResponseSchema,
  scoreHistoryResponseSchema,
  scoreResponseSchema,
  streakResponseSchema,
  weekProgressResponseSchema,
  weekRangeResponseSchema,
  weeklyTargetsResponseSchema,
  weightPlanResponseSchema,
  weightsResponseSchema,
  type AlcoholFreeStretchResponse,
  type CalendarDateText,
  type DayInput,
  type DayRangeResponse,
  type DayResponse,
  type DefaultDayResponse,
  type DrinkStatisticsResponse,
  type GoalsInput,
  type GoalsResponse,
  type IsoWeekText,
  type PeopleResponse,
  type PeopleSeenResponse,
  type SocialResponse,
  type RecordsResponse,
  type ScoreHistoryResponse,
  type ScoreResponse,
  type StreakResponse,
  type WeekProgressResponse,
  type WeekRangeResponse,
  type WeeklyTargetsResponse,
  type WeightPlanResponse,
  type WeightsResponse,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

export interface DayRange {
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
}

export function fetchDefaultDay(): Promise<DefaultDayResponse> {
  return requestJson(defaultDayResponseSchema, "/days/default");
}

export function fetchDay(date: CalendarDateText): Promise<DayResponse> {
  return requestJson(dayResponseSchema, `/days/${date}`);
}

export function putDay(
  date: CalendarDateText,
  input: DayInput,
): Promise<DayResponse> {
  return requestJson(
    dayResponseSchema,
    `/days/${date}`,
    jsonBody("PUT", input),
  );
}

export function fetchDaySummaries(range: DayRange): Promise<DayRangeResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(dayRangeResponseSchema, `/days?${query.toString()}`);
}

export function fetchStreak(): Promise<StreakResponse> {
  return requestJson(streakResponseSchema, "/streak");
}

export function fetchRecords(): Promise<RecordsResponse> {
  return requestJson(recordsResponseSchema, "/records");
}

export function fetchAlcoholFreeStretch(): Promise<AlcoholFreeStretchResponse> {
  return requestJson(alcoholFreeStretchResponseSchema, "/alcohol-free-stretch");
}

export function fetchGoals(): Promise<GoalsResponse> {
  return requestJson(goalsSchema, "/goals");
}

export function putGoals(input: GoalsInput): Promise<GoalsResponse> {
  return requestJson(goalsSchema, "/goals", jsonBody("PUT", input));
}

export function fetchWeekProgress(
  isoWeek: IsoWeekText,
  through?: CalendarDateText,
): Promise<WeekProgressResponse> {
  const query =
    through === undefined
      ? ""
      : `?${new URLSearchParams({ through }).toString()}`;
  return requestJson(weekProgressResponseSchema, `/weeks/${isoWeek}${query}`);
}

export function fetchWeeklyTargets(
  isoWeek: IsoWeekText,
  through?: CalendarDateText,
): Promise<WeeklyTargetsResponse> {
  const query =
    through === undefined
      ? ""
      : `?${new URLSearchParams({ through }).toString()}`;
  return requestJson(
    weeklyTargetsResponseSchema,
    `/weeks/${isoWeek}/targets${query}`,
  );
}

export interface WeekRange {
  readonly from: IsoWeekText;
  readonly to: IsoWeekText;
}

export function fetchWeekRange(range: WeekRange): Promise<WeekRangeResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(weekRangeResponseSchema, `/weeks?${query.toString()}`);
}

export function fetchWeights(range: DayRange): Promise<WeightsResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(weightsResponseSchema, `/weights?${query.toString()}`);
}

export function fetchWeightPlan(): Promise<WeightPlanResponse> {
  return requestJson(weightPlanResponseSchema, "/weight-plan");
}

export function fetchDrinkStatistics(
  date: CalendarDateText,
): Promise<DrinkStatisticsResponse> {
  return requestJson(
    drinkStatisticsResponseSchema,
    `/drink-statistics/${date}`,
  );
}

export function fetchScore(): Promise<ScoreResponse> {
  return requestJson(scoreResponseSchema, "/score");
}

export function fetchScoreHistory(
  range: DayRange,
): Promise<ScoreHistoryResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(
    scoreHistoryResponseSchema,
    `/score/history?${query.toString()}`,
  );
}

export function fetchPeople(): Promise<PeopleResponse> {
  return requestJson(peopleResponseSchema, "/people");
}

export function fetchSocial(date?: CalendarDateText): Promise<SocialResponse> {
  const query =
    date === undefined ? "" : `?${new URLSearchParams({ date }).toString()}`;
  return requestJson(socialResponseSchema, `/social${query}`);
}

export function fetchPeopleSeen(
  date?: CalendarDateText,
): Promise<PeopleSeenResponse> {
  const query =
    date === undefined ? "" : `?${new URLSearchParams({ date }).toString()}`;
  return requestJson(peopleSeenResponseSchema, `/people/seen${query}`);
}
