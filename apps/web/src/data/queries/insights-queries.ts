import type {
  AreaInsightsResponse,
  CalendarDateText,
  InsightArea,
  Language,
} from "@lifeos/contracts";
import { skipToken, useQuery } from "@tanstack/react-query";
import { fetchAreaInsights } from "../endpoints/insights-endpoints";
import type { ServerState } from "./day-queries";
import { queryKeys } from "./query-keys";

export function useAreaInsights(
  area: InsightArea,
  date: CalendarDateText | undefined,
  language: Language = "en",
): ServerState<AreaInsightsResponse> {
  return useQuery({
    queryKey: queryKeys.insights(area, date ?? "", language),
    queryFn:
      date === undefined
        ? skipToken
        : () => fetchAreaInsights(area, date, language),
  });
}
