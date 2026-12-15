import type {
  CalendarDateText,
  GarminActivitiesResponse,
  GarminDaysResponse,
  GarminStatusResponse,
  GarminSync,
  RunningWeeksResponse,
} from "@lifeos/contracts";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import type { DayRange, WeekRange } from "../endpoints/endpoints";
import {
  fetchGarminActivities,
  fetchGarminDays,
  fetchGarminStatus,
  fetchRunningWeeks,
  postGarminSync,
} from "../endpoints/garmin-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export const GARMIN_STATUS_POLL_MILLISECONDS = 2000;

const POLL_META_KEY = "pollMilliseconds";

export function setGarminStatusPolling(
  client: QueryClient,
  milliseconds: number,
): void {
  client.setQueryDefaults(queryKeys.garminStatus, {
    meta: { [POLL_META_KEY]: milliseconds },
  });
}

function pollMillisecondsOf(client: QueryClient): number {
  const configured = client.getQueryDefaults(queryKeys.garminStatus).meta?.[
    POLL_META_KEY
  ];
  return typeof configured === "number"
    ? configured
    : GARMIN_STATUS_POLL_MILLISECONDS;
}

export function useGarminStatus(): ServerState<GarminStatusResponse> {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.garminStatus,
    queryFn: fetchGarminStatus,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.state === "running"
        ? pollMillisecondsOf(client)
        : false,
  });
}

function asRunning(
  status: GarminStatusResponse | undefined,
  sync: GarminSync,
): GarminStatusResponse | undefined {
  return status === undefined
    ? undefined
    : { ...status, state: "running", running: sync };
}

function finishedSyncId(
  status: GarminStatusResponse | undefined,
): number | null {
  return status?.state === "idle" ? (status.lastSync?.id ?? null) : null;
}

export interface GarminSyncControl {
  readonly status: ServerState<GarminStatusResponse>;
  readonly start: () => void;
  readonly starting: boolean;
  readonly startFailed: boolean;
}

export function useGarminSync(): GarminSyncControl {
  const client = useQueryClient();
  const status = useGarminStatus();
  const mutation = useMutation({
    mutationFn: postGarminSync,
    onSuccess: async ({ sync }) => {
      client.setQueryData<GarminStatusResponse>(
        queryKeys.garminStatus,
        (current) => asRunning(current, sync),
      );
      await client.invalidateQueries({ queryKey: queryKeys.garminStatus });
    },
  });

  const finishedId = finishedSyncId(status.data);
  const seenFinishedId = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (status.data === undefined) {
      return;
    }
    const seen = seenFinishedId.current;
    seenFinishedId.current = finishedId;
    if (seen !== undefined && finishedId !== null && finishedId !== seen) {
      void client.invalidateQueries({ queryKey: queryKeys.allGarminData });
      void client.invalidateQueries({ queryKey: queryKeys.records });
      void client.invalidateQueries({ queryKey: queryKeys.allScores });
      void client.invalidateQueries({ queryKey: queryKeys.allMilestones });
      void client.invalidateQueries({ queryKey: queryKeys.allStatistics });
      void client.invalidateQueries({ queryKey: queryKeys.allOccurrences });
      void client.invalidateQueries({ queryKey: queryKeys.allInsights });
      void client.invalidateQueries({ queryKey: queryKeys.allPlans });
    }
  }, [client, finishedId, status.data]);

  const { mutate } = mutation;
  const start = useCallback(() => {
    mutate();
  }, [mutate]);

  return {
    status,
    start,
    starting: mutation.isPending,
    startFailed: mutation.isError,
  };
}

export function useGarminDays(
  range: DayRange | undefined,
): ServerState<GarminDaysResponse> {
  return useQuery({
    queryKey: queryKeys.garminDays(range ?? { from: "", to: "" }),
    queryFn: range === undefined ? skipToken : () => fetchGarminDays(range),
  });
}

export function useGarminActivities(
  range: DayRange | undefined,
  runsOnly: boolean,
): ServerState<GarminActivitiesResponse> {
  return useQuery({
    queryKey: queryKeys.garminActivities(
      range ?? { from: "", to: "" },
      runsOnly,
    ),
    queryFn:
      range === undefined
        ? skipToken
        : () => fetchGarminActivities(range, runsOnly),
  });
}

export function useRunningWeeks(
  range: WeekRange | undefined,
  through?: CalendarDateText,
): ServerState<RunningWeeksResponse> {
  return useQuery({
    queryKey: queryKeys.runningWeeks(range ?? { from: "", to: "" }, through),
    queryFn:
      range === undefined ? skipToken : () => fetchRunningWeeks(range, through),
  });
}
