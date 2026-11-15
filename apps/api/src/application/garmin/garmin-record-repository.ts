import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import type { UpsertCounts } from "../../domain/garmin/garmin-sync.js";

export interface GarminRecordRepository {
  upsertDailySummaries(
    summaries: readonly GarminDailySummary[],
    fetchedAt: Date,
  ): Promise<UpsertCounts>;
  upsertSleeps(
    sleeps: readonly GarminSleep[],
    fetchedAt: Date,
  ): Promise<UpsertCounts>;
  upsertActivities(
    activities: readonly GarminActivity[],
    fetchedAt: Date,
  ): Promise<UpsertCounts>;
  findDailySummaries(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminDailySummary[]>;
  findSleeps(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminSleep[]>;
  findActivities(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminActivity[]>;
  holdsRecords(): Promise<boolean>;
  removeAll(): Promise<void>;
}

export const GARMIN_RECORD_REPOSITORY = Symbol("GarminRecordRepository");
