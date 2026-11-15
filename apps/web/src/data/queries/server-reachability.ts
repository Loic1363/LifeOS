import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";
import { ApiUnreachableError } from "../http/api-error";

export interface ServerReachability {
  readonly unreachable: boolean;
  readonly retry: () => void;
}

function serverUnreachable(client: QueryClient): boolean {
  return client
    .getQueryCache()
    .getAll()
    .some(
      (query) =>
        query.state.status === "error" &&
        query.state.error instanceof ApiUnreachableError,
    );
}

export function useServerReachability(): ServerReachability {
  const client = useQueryClient();
  const subscribe = useCallback(
    (notify: () => void) => client.getQueryCache().subscribe(notify),
    [client],
  );
  const unreachable = useSyncExternalStore(subscribe, () =>
    serverUnreachable(client),
  );
  const retry = useCallback(() => {
    void client.refetchQueries({
      predicate: (query) => query.state.status === "error",
    });
  }, [client]);
  return { unreachable, retry };
}
