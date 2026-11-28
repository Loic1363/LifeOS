import type {
  FreshStartResponse,
  Operation,
  ResetInput,
} from "@lifeos/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  fetchFreshStart,
  postReset,
  postUndoReset,
} from "../endpoints/fresh-start-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useFreshStart(): ServerState<FreshStartResponse> {
  return useQuery({
    queryKey: queryKeys.freshStart,
    queryFn: fetchFreshStart,
    refetchOnWindowFocus: true,
  });
}

export interface FreshStartActions {
  readonly reset: (input: ResetInput) => Promise<FreshStartResponse>;
  readonly undo: (password: string) => Promise<Operation>;
}

export function useFreshStartActions(): FreshStartActions {
  const client = useQueryClient();
  return useMemo(
    () => ({
      reset: async (input) => {
        const state = await postReset(input);
        await client.invalidateQueries();
        client.setQueryData(queryKeys.freshStart, state);
        return state;
      },
      undo: async (password) => {
        const operation = await postUndoReset({ password });
        await client.invalidateQueries({ queryKey: queryKeys.updates });
        return operation;
      },
    }),
    [client],
  );
}
