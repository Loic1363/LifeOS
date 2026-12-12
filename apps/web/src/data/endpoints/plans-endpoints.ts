import {
  planDayResponseSchema,
  planOccurrenceResponseSchema,
  planPresetsResponseSchema,
  planPreviewResponseSchema,
  planSchema,
  planStatisticsResponseSchema,
  plansResponseSchema,
  type CalendarDateText,
  type NewPlanFields,
  type Plan,
  type PlanDayResponse,
  type PlanFields,
  type PlanOccurrenceActionFields,
  type PlanOccurrenceResponse,
  type PlanPresetsResponse,
  type PlanPreviewFields,
  type PlanPreviewResponse,
  type PlanStatisticsResponse,
  type PlanStatus,
  type PlansResponse,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

const PLANS = "/plans";

function planPath(id: number): string {
  return `${PLANS}/${String(id)}`;
}

export function fetchPlans(): Promise<PlansResponse> {
  return requestJson(plansResponseSchema, PLANS);
}

export function fetchPlanPresets(): Promise<PlanPresetsResponse> {
  return requestJson(planPresetsResponseSchema, `${PLANS}/presets`);
}

export function fetchPlanDay(date: CalendarDateText): Promise<PlanDayResponse> {
  return requestJson(
    planDayResponseSchema,
    `${PLANS}/day?date=${encodeURIComponent(date)}`,
  );
}

export function fetchPlanStatistics(
  weeks: number,
): Promise<PlanStatisticsResponse> {
  return requestJson(
    planStatisticsResponseSchema,
    `${PLANS}/statistics?weeks=${String(weeks)}`,
  );
}

export function postPlanPreview(
  input: PlanPreviewFields,
): Promise<PlanPreviewResponse> {
  return requestJson(
    planPreviewResponseSchema,
    `${PLANS}/preview`,
    jsonBody("POST", input),
  );
}

export function postPlan(input: NewPlanFields): Promise<Plan> {
  return requestJson(planSchema, PLANS, jsonBody("POST", input));
}

export function putPlan(id: number, input: PlanFields): Promise<Plan> {
  return requestJson(planSchema, planPath(id), jsonBody("PUT", input));
}

export function putPlanStatus(id: number, status: PlanStatus): Promise<Plan> {
  return requestJson(
    planSchema,
    `${planPath(id)}/status`,
    jsonBody("PUT", { status }),
  );
}

export function putPlanOccurrence(
  planId: number,
  dueOn: CalendarDateText,
  action: PlanOccurrenceActionFields,
): Promise<PlanOccurrenceResponse> {
  return requestJson(
    planOccurrenceResponseSchema,
    `${planPath(planId)}/occurrences/${dueOn}`,
    jsonBody("PUT", action),
  );
}
