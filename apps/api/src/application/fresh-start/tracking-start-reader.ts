import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { TrackingStart } from "../../domain/fresh-start/fresh-start-record.js";

export interface TrackingStartReader {
  load(): Promise<TrackingStart | null>;
}

export const NEVER_RESET: TrackingStartReader = {
  load: () => Promise.resolve(null),
};

export async function countedFrom(
  reader: TrackingStartReader,
): Promise<CalendarDate | null> {
  return (await reader.load())?.startDate ?? null;
}

export async function milestonesCountedFrom(
  reader: TrackingStartReader,
): Promise<CalendarDate | null> {
  return (await reader.load())?.milestonesFrom ?? null;
}

export const TRACKING_START_READER = Symbol("TrackingStartReader");
