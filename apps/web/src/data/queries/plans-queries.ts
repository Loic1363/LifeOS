import type {
  CalendarDateText,
  NewPlanFields,
  Plan,
  PlanDayResponse,
  PlanFields,
  PlanOccurrenceActionFields,
  PlanOccurrenceResponse,
  PlanPresetsResponse,
  PlanPreviewFields,
  PlanPreviewResponse,
  PlanStatisticsResponse,
  PlanStatus,
  PlansResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import {
  fetchPlanDay,
  fetchPlanPresets,
  fetchPlanStatistics,
  fetchPlans,
  postPlan,
  postPlanPreview,
  putPlan,
  putPlanOccurrence,
  putPlanStatus,
} from "../endpoints/plans-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function usePlans(): ServerState<PlansResponse> {
  return useQuery({ queryKey: queryKeys.plans, queryFn: fetchPlans });
}

export function usePlanPresets(): ServerState<PlanPresetsResponse> {
  return useQuery({
    queryKey: queryKeys.planPresets,
    queryFn: fetchPlanPresets,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function usePlanPreview(
  input: PlanPreviewFields | null,
): ServerState<PlanPreviewResponse> {
  return useQuery({
    queryKey: queryKeys.planPreview(JSON.stringify(input)),
    queryFn: input === null ? skipToken : () => postPlanPreview(input),
    placeholderData: (previous) => previous,
    staleTime: 0,
  });
}

export function usePlanDay(
  date: CalendarDateText | undefined,
): ServerState<PlanDayResponse> {
  return useQuery({
    queryKey: queryKeys.planDay(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchPlanDay(date),
    placeholderData: (previous) => previous,
  });
}

export function usePlanStatistics(
  weeks: number,
): ServerState<PlanStatisticsResponse> {
  return useQuery({
    queryKey: queryKeys.planStatistics(weeks),
    queryFn: () => fetchPlanStatistics(weeks),
    placeholderData: (previous) => previous,
  });
}

export interface PlanActions {
  readonly add: (input: NewPlanFields) => Promise<Plan>;
  readonly update: (id: number, input: PlanFields) => Promise<Plan>;
  readonly setStatus: (id: number, status: PlanStatus) => Promise<Plan>;
  readonly act: (
    planId: number,
    dueOn: CalendarDateText,
    action: PlanOccurrenceActionFields,
  ) => Promise<PlanOccurrenceResponse>;
}

export async function reloadPlans(client: QueryClient): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.allPlans }),
    client.invalidateQueries({ queryKey: queryKeys.allOccurrences }),
    client.invalidateQueries({ queryKey: queryKeys.allScores }),
    client.invalidateQueries({ queryKey: queryKeys.allMilestones }),
  ]);
}

async function afterChange<Saved>(
  client: QueryClient,
  change: Promise<Saved>,
): Promise<Saved> {
  const saved = await change;
  await reloadPlans(client);
  return saved;
}

export function planActions(client: QueryClient): PlanActions {
  return {
    add: (input) => afterChange(client, postPlan(input)),
    update: (id, input) => afterChange(client, putPlan(id, input)),
    setStatus: (id, status) => afterChange(client, putPlanStatus(id, status)),
    act: (planId, dueOn, action) =>
      afterChange(client, putPlanOccurrence(planId, dueOn, action)),
  };
}

export function usePlanActions(): PlanActions {
  const client = useQueryClient();
  return useMemo(() => planActions(client), [client]);
}
