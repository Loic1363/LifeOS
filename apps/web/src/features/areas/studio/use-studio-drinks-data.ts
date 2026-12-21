import type { Language } from "@lifeos/contracts";
import type { RetryableQuery } from "../LoadFailure";
import { useDrinksData } from "../use-drinks-data";
import { recentAverage } from "./recent-averages";
import type { StudioDrinksData } from "./studio-drinks-data";
import { useDrinksAverages } from "./use-averages";
import { useDayHistory } from "./use-day-history";

export interface StudioDrinksQueries {
  readonly data: StudioDrinksData;
  readonly allQueries: readonly RetryableQuery[];
}

export function useStudioDrinksData(language: Language): StudioDrinksQueries {
  const shown = useDrinksData(language);
  const { averages, averageQueries } = useDrinksAverages(shown.today);
  const { history, historyQueries } = useDayHistory(shown.today);
  return {
    data: {
      ...shown,
      history,
      averages: {
        ...averages,
        soda: recentAverage(shown.days.map((day) => day.sodaMl)),
      },
    },
    allQueries: [...shown.queries, ...averageQueries, ...historyQueries],
  };
}
