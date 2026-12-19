import {
  areaInsightsResponseSchema,
  type AreaInsightsResponse,
  type CalendarDateText,
  type InsightArea,
  type Language,
} from "@lifeos/contracts";
import { requestJson } from "../http/request";

const AREA_PAGES_LANGUAGE: Language = "en";

export function fetchAreaInsights(
  area: InsightArea,
  date: CalendarDateText,
): Promise<AreaInsightsResponse> {
  return requestJson(
    areaInsightsResponseSchema,
    `/insights/${area}?date=${date}&language=${AREA_PAGES_LANGUAGE}`,
  );
}
