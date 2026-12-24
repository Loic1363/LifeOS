import type {
  DayRangeResponse,
  DayResponse,
  DaySummary,
} from "@lifeos/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./query-keys";

export function toDaySummary(day: DayResponse): DaySummary {
  return {
    date: day.date,
    logged: day.logged,
    weightKg: day.weightKg,
    weightEstimated: day.weightEstimated,
    mood: day.mood,
    energy: day.energy,
    outings: day.outings,
    alcoholicDrinks: day.totals.alcoholicDrinks,
    alcoholUnits: day.totals.alcoholUnits,
    coffeeCups: day.totals.coffeeCups,
    waterMl: day.totals.volumeMlByType.water,
    sodaMl: day.totals.volumeMlByType.soda,
    alcoholicKcal: day.totals.alcoholicKcal,
    sugaryKcal: day.totals.sugaryKcal,
    hasMemo: day.memo !== null,
  };
}

function withSavedDay(
  range: DayRangeResponse | undefined,
  day: DayResponse,
): DayRangeResponse | undefined {
  if (range === undefined) {
    return undefined;
  }
  return {
    days: range.days.map((summary) =>
      summary.date === day.date ? toDaySummary(day) : summary,
    ),
  };
}

export async function applySavedDay(
  client: QueryClient,
  day: DayResponse,
): Promise<void> {
  client.setQueryData(queryKeys.day(day.date), day);
  client.setQueriesData<DayRangeResponse>(
    { queryKey: queryKeys.allDaySummaries },
    (range) => withSavedDay(range, day),
  );
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.streak }),
    client.invalidateQueries({ queryKey: queryKeys.records }),
    client.invalidateQueries({ queryKey: queryKeys.alcoholFreeStretch }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
    client.invalidateQueries({ queryKey: queryKeys.allWeeks }),
    client.invalidateQueries({ queryKey: queryKeys.allWeights }),
    client.invalidateQueries({ queryKey: queryKeys.weightPlan }),
    client.invalidateQueries({ queryKey: queryKeys.allDrinkStatistics }),
    client.invalidateQueries({ queryKey: queryKeys.allOccurrences }),
    client.invalidateQueries({ queryKey: queryKeys.allDayMarks }),
    client.invalidateQueries({ queryKey: queryKeys.allPeople }),
    client.invalidateQueries({ queryKey: queryKeys.allInsights }),
  ]);
}
