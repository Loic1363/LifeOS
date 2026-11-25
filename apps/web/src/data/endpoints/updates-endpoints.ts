import {
  type InstallInput,
  type Operation,
  type OperationDetail,
  type OperationHistory,
  type OperationProgress,
  type PlanResponse,
  type SystemStatusResponse,
  type UpdatesResponse,
  operationDetailSchema,
  operationHistorySchema,
  operationProgressSchema,
  operationSchema,
  planResponseSchema,
  systemStatusResponseSchema,
  updatesResponseSchema,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

const UPDATES = "/updates";

export function fetchUpdates(): Promise<UpdatesResponse> {
  return requestJson(updatesResponseSchema, UPDATES);
}

export function postUpdatesCheck(): Promise<UpdatesResponse> {
  return requestJson(updatesResponseSchema, `${UPDATES}/check`, {
    method: "POST",
  });
}

export function fetchPlan(version: string): Promise<PlanResponse> {
  return requestJson(
    planResponseSchema,
    `${UPDATES}/plan/${encodeURIComponent(version)}`,
  );
}

export function postInstall(input: InstallInput): Promise<Operation> {
  return requestJson(
    operationSchema,
    `${UPDATES}/install`,
    jsonBody("POST", input),
  );
}

export function fetchOperationProgress(): Promise<OperationProgress> {
  return requestJson(operationProgressSchema, `${UPDATES}/operation`, {
    cache: "no-store",
  });
}

export function fetchOperationHistory(): Promise<OperationHistory> {
  return requestJson(operationHistorySchema, `${UPDATES}/history`);
}

export function fetchOperationDetail(id: string): Promise<OperationDetail> {
  return requestJson(
    operationDetailSchema,
    `${UPDATES}/history/${encodeURIComponent(id)}`,
  );
}

export function putUpdatePreferences(
  automatic: boolean,
  password: string,
): Promise<UpdatesResponse> {
  return requestJson(
    updatesResponseSchema,
    `${UPDATES}/preferences`,
    jsonBody("PUT", { automatic, password }),
  );
}

export function putReleasesToken(
  token: string,
  password: string,
): Promise<UpdatesResponse> {
  return requestJson(
    updatesResponseSchema,
    `${UPDATES}/releases-token`,
    jsonBody("PUT", { token, password }),
  );
}

export function deleteReleasesToken(
  password: string,
): Promise<UpdatesResponse> {
  return requestJson(updatesResponseSchema, `${UPDATES}/releases-token`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
}

export function putRegistryTokenExpiry(
  expiresOn: string | null,
  password: string,
): Promise<UpdatesResponse> {
  return requestJson(
    updatesResponseSchema,
    `${UPDATES}/registry-token-expiry`,
    jsonBody("PUT", { expiresOn, password }),
  );
}

export function postRemindLater(): Promise<UpdatesResponse> {
  return requestJson(updatesResponseSchema, `${UPDATES}/remind-later`, {
    method: "POST",
  });
}

export function postSkipVersion(version: string): Promise<UpdatesResponse> {
  return requestJson(
    updatesResponseSchema,
    `${UPDATES}/skip`,
    jsonBody("POST", { version }),
  );
}

export function postNoticeSeen(operationId: string): Promise<UpdatesResponse> {
  return requestJson(
    updatesResponseSchema,
    `${UPDATES}/notice-seen`,
    jsonBody("POST", { operationId }),
  );
}

export function fetchSystemStatus(): Promise<SystemStatusResponse> {
  return requestJson(systemStatusResponseSchema, "/system-status");
}
