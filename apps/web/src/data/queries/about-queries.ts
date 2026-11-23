import type { AboutResponse } from "@lifeos/contracts";
import { useQuery } from "@tanstack/react-query";
import { fetchAbout } from "../endpoints/about-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useAbout(): ServerState<AboutResponse> {
  return useQuery({
    queryKey: queryKeys.about,
    queryFn: fetchAbout,
    refetchOnWindowFocus: true,
  });
}
