import type {
  CalendarDateText,
  RoadDayResponse,
  RoadMapResponse,
} from "@lifeos/contracts";
import { skipToken, useQuery } from "@tanstack/react-query";
import { fetchRoadDay, fetchRoadMap } from "../endpoints/road-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useRoadDay(
  date: CalendarDateText | undefined,
): ServerState<RoadDayResponse> {
  return useQuery({
    queryKey: queryKeys.roadDay(date ?? ""),
    queryFn: date === undefined ? skipToken : () => fetchRoadDay(date),
    refetchOnMount: "always",
  });
}

export function useRoadMap(wanted: boolean): ServerState<RoadMapResponse> {
  return useQuery({
    queryKey: queryKeys.roadMap,
    queryFn: wanted ? fetchRoadMap : skipToken,
  });
}
