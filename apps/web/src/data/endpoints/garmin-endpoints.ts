import {
  garminActivitiesResponseSchema,
  garminDaysResponseSchema,
  garminStatusResponseSchema,
  garminSyncResponseSchema,
  runningWeeksResponseSchema,
  type CalendarDateText,
  type GarminActivitiesResponse,
  type GarminDaysResponse,
  type GarminStatusResponse,
  type GarminSyncResponse,
  type RunningWeeksResponse,
} from "@lifeos/contracts";
import { requestJson } from "../http/request";
import type { DayRange, WeekRange } from "./endpoints";

export function fetchGarminStatus(): Promise<GarminStatusResponse> {
  return requestJson(garminStatusResponseSchema, "/garmin/status");
}

export function postGarminSync(): Promise<GarminSyncResponse> {
  return requestJson(garminSyncResponseSchema, "/garmin/sync", {
    method: "POST",
  });
}

export function fetchGarminDays(range: DayRange): Promise<GarminDaysResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  return requestJson(
    garminDaysResponseSchema,
    `/garmin/days?${query.toString()}`,
  );
}

export function fetchGarminActivities(
  range: DayRange,
  runsOnly: boolean,
): Promise<GarminActivitiesResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  if (runsOnly) {
    query.set("runs", "true");
  }
  return requestJson(
    garminActivitiesResponseSchema,
    `/garmin/activities?${query.toString()}`,
  );
}

export function fetchRunningWeeks(
  range: WeekRange,
  through?: CalendarDateText,
): Promise<RunningWeeksResponse> {
  const query = new URLSearchParams({ from: range.from, to: range.to });
  if (through !== undefined) {
    query.set("through", through);
  }
  return requestJson(
    runningWeeksResponseSchema,
    `/garmin/running-weeks?${query.toString()}`,
  );
}
