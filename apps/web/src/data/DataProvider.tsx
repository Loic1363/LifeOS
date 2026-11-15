import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactElement, type ReactNode } from "react";
import {
  GARMIN_STATUS_POLL_MILLISECONDS,
  setGarminStatusPolling,
} from "./queries/garmin-queries";

export type DataClient = QueryClient;

export interface DataClientOptions {
  readonly retries?: number;
  readonly staleAfterMilliseconds?: number;
  readonly garminStatusPollMilliseconds?: number;
}

const STALE_AFTER_MILLISECONDS = 30_000;
const QUERY_RETRIES = 1;

export function createDataClient({
  retries = QUERY_RETRIES,
  staleAfterMilliseconds = STALE_AFTER_MILLISECONDS,
  garminStatusPollMilliseconds = GARMIN_STATUS_POLL_MILLISECONDS,
}: DataClientOptions = {}): DataClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: staleAfterMilliseconds,
        retry: retries,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
  setGarminStatusPolling(client, garminStatusPollMilliseconds);
  return client;
}

export interface DataProviderProps {
  client?: DataClient;
  children: ReactNode;
}

export function DataProvider({
  client,
  children,
}: DataProviderProps): ReactElement {
  const [ownClient] = useState(() => client ?? createDataClient());
  return (
    <QueryClientProvider client={client ?? ownClient}>
      {children}
    </QueryClientProvider>
  );
}
