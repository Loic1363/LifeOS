import {
  areaInsightsResponseSchema,
  type AreaInsightsResponse,
  type CalendarDateText,
  type InsightArea,
} from "@lifeos/contracts";
import { requestJson } from "../http/request";

export function fetchAreaInsights(
  area: InsightArea,
  date: CalendarDateText,
): Promise<AreaInsightsResponse> {
  return requestJson(
    areaInsightsResponseSchema,
    `/insights/${area}?date=${date}`,
  );
}
