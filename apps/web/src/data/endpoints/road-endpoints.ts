import {
  roadDayResponseSchema,
  roadMapResponseSchema,
  type CalendarDateText,
  type RoadDayResponse,
  type RoadMapResponse,
} from "@lifeos/contracts";
import { API_BASE_PATH, requestJson } from "../http/request";

export function fetchRoadDay(date: CalendarDateText): Promise<RoadDayResponse> {
  return requestJson(roadDayResponseSchema, `/road/day/${date}`);
}

export function fetchRoadMap(): Promise<RoadMapResponse> {
  return requestJson(roadMapResponseSchema, "/road/map");
}

export function roadMapTilesAddress(version: string, origin: string): string {
  return `${origin}${API_BASE_PATH}/road/map/tiles/{z}/{x}/{y}?${new URLSearchParams({ version }).toString()}`;
}
