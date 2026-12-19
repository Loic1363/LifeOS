import type {
  AlcoholFreeStretchResponse,
  AreaInsightsResponse,
  CalendarDateText,
  DaySummary,
  DrinkStatisticsResponse,
  GoalsResponse,
  Language,
  WeekProgressResponse,
} from "@lifeos/contracts";
import {
  daysEndingOn,
  daysSince,
  periodsSince,
  useAlcoholFreeStretch,
  useAreaInsights,
  useDaySummaries,
  useDefaultDay,
  useDrinkStatistics,
  useFreshStart,
  useGoals,
  useWeekRange,
  weeksEndingOn,
} from "../../data";
import { DRINKS_DAYS, DRINKS_WEEKS } from "./drinks-view";
import type { RetryableQuery } from "./LoadFailure";

export interface DrinksData {
  readonly today: CalendarDateText | undefined;
  readonly loading: boolean;
  readonly weeks: readonly WeekProgressResponse[];
  readonly days: readonly DaySummary[];
  readonly goals: GoalsResponse | undefined;
  readonly statistics: DrinkStatisticsResponse | undefined;
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly insights: AreaInsightsResponse | undefined;
  readonly queries: readonly RetryableQuery[];
}

export function useDrinksData(language: Language): DrinksData {
  const defaultDay = useDefaultDay();
  const today = defaultDay.data?.date;
  const weeks = useWeekRange(
    today === undefined ? undefined : weeksEndingOn(today, DRINKS_WEEKS),
  );
  const days = useDaySummaries(
    today === undefined ? undefined : daysEndingOn(today, DRINKS_DAYS),
  );
  const goals = useGoals();
  const statistics = useDrinkStatistics(today);
  const stretch = useAlcoholFreeStretch();
  const drinksStart = useFreshStart().data?.categoryStarts.drinks;
  const insights = useAreaInsights("drinks", today, language);
  return {
    today,
    loading: weeks.data === undefined || days.data === undefined,
    weeks: periodsSince(weeks.data?.weeks ?? [], drinksStart),
    days: daysSince(days.data?.days ?? [], drinksStart),
    goals: goals.data,
    statistics: statistics.data,
    stretch: stretch.data,
    insights: insights.data,
    queries: [defaultDay, weeks, days, goals, statistics, stretch],
  };
}
