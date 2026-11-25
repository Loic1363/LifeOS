import type {
  InstallInput,
  Operation,
  OperationDetail,
  OperationHistory,
  OperationProgress,
  PlanResponse,
  SystemStatusResponse,
  UpdatesResponse,
} from "@lifeos/contracts";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteReleasesToken,
  fetchOperationDetail,
  fetchOperationHistory,
  fetchOperationProgress,
  fetchPlan,
  fetchSystemStatus,
  fetchUpdates,
  postInstall,
  postNoticeSeen,
  postRemindLater,
  postSkipVersion,
  postUpdatesCheck,
  putRegistryTokenExpiry,
  putReleasesToken,
  putUpdatePreferences,
} from "../endpoints/updates-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export const OPERATION_POLL_MS = 1500;
export const SYSTEM_STATUS_REFRESH_MS = 30_000;

export function useUpdates(): ServerState<UpdatesResponse> {
  return useQuery({
    queryKey: queryKeys.updates,
    queryFn: fetchUpdates,
    refetchOnWindowFocus: true,
  });
}

export interface UpdateActions {
  readonly check: () => Promise<UpdatesResponse>;
  readonly plan: (version: string) => Promise<PlanResponse>;
  readonly install: (input: InstallInput) => Promise<Operation>;
  readonly setAutomatic: (
    automatic: boolean,
    password: string,
  ) => Promise<UpdatesResponse>;
  readonly setReleasesToken: (
    token: string,
    password: string,
  ) => Promise<UpdatesResponse>;
  readonly removeReleasesToken: (password: string) => Promise<UpdatesResponse>;
  readonly setRegistryTokenExpiry: (
    expiresOn: string | null,
    password: string,
  ) => Promise<UpdatesResponse>;
  readonly remindLater: () => Promise<UpdatesResponse>;
  readonly skip: (version: string) => Promise<UpdatesResponse>;
  readonly noticeSeen: (operationId: string) => Promise<UpdatesResponse>;
}

export function useUpdateActions(): UpdateActions {
  const client = useQueryClient();
  return useMemo(() => {
    const kept = async (
      answer: Promise<UpdatesResponse>,
    ): Promise<UpdatesResponse> => {
      const updates = await answer;
      client.setQueryData(queryKeys.updates, updates);
      return updates;
    };
    return {
      check: () => kept(postUpdatesCheck()),
      plan: fetchPlan,
      install: async (input) => {
        const operation = await postInstall(input);
        await client.invalidateQueries({ queryKey: queryKeys.updates });
        return operation;
      },
      setAutomatic: (automatic, password) =>
        kept(putUpdatePreferences(automatic, password)),
      setReleasesToken: (token, password) =>
        kept(putReleasesToken(token, password)),
      removeReleasesToken: (password) => kept(deleteReleasesToken(password)),
      setRegistryTokenExpiry: (expiresOn, password) =>
        kept(putRegistryTokenExpiry(expiresOn, password)),
      remindLater: () => kept(postRemindLater()),
      skip: (version) => kept(postSkipVersion(version)),
      noticeSeen: (operationId) => kept(postNoticeSeen(operationId)),
    };
  }, [client]);
}

export function useOperationHistory(): ServerState<OperationHistory> {
  return useQuery({
    queryKey: queryKeys.operationHistory,
    queryFn: fetchOperationHistory,
  });
}

export function useOperationDetail(
  id: string | null,
): ServerState<OperationDetail> {
  return useQuery({
    queryKey: queryKeys.operationDetail(id ?? ""),
    queryFn: id === null ? skipToken : () => fetchOperationDetail(id),
  });
}

export function useSystemStatus(): ServerState<SystemStatusResponse> {
  return useQuery({
    queryKey: queryKeys.systemStatus,
    queryFn: fetchSystemStatus,
    refetchInterval: SYSTEM_STATUS_REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export interface OperationWatch {
  readonly progress: OperationProgress | null;
  readonly reconnecting: boolean;
}

export function useOperationPolling(
  active: boolean,
  intervalMs: number = OPERATION_POLL_MS,
): OperationWatch {
  const [watch, setWatch] = useState<OperationWatch>({
    progress: null,
    reconnecting: false,
  });
  useEffect(() => {
    if (!active) {
      return;
    }
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const poll = (): void => {
      fetchOperationProgress()
        .then((progress) => {
          if (!stopped) {
            setWatch({ progress, reconnecting: false });
          }
        })
        .catch(() => {
          if (!stopped) {
            setWatch((current) => ({ ...current, reconnecting: true }));
          }
        })
        .finally(() => {
          if (!stopped) {
            timer = setTimeout(poll, intervalMs);
          }
        });
    };
    poll();
    return () => {
      stopped = true;
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [active, intervalMs]);
  return watch;
}

export function useRefreshAfterOperation(): () => void {
  const client = useQueryClient();
  return useCallback(() => {
    void client.invalidateQueries();
  }, [client]);
}
