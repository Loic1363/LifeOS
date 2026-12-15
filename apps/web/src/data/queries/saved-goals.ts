import type { GoalsResponse } from "@lifeos/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./query-keys";

export async function applySavedGoals(
  client: QueryClient,
  goals: GoalsResponse,
): Promise<void> {
  client.setQueryData(queryKeys.goals, goals);
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allWeeks }),
    client.invalidateQueries({ queryKey: queryKeys.weightPlan }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
    client.invalidateQueries({ queryKey: queryKeys.allStatistics }),
    client.invalidateQueries({ queryKey: queryKeys.allInsights }),
  ]);
}
