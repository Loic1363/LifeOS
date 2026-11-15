import type {
  GarminActivity,
  GarminDailySummary,
  GarminRecords,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import type {
  GarminSyncCounts,
  UpsertCounts,
} from "../../domain/garmin/garmin-sync.js";
import type { Clock } from "../clock.js";
import type { GarminRecordRepository } from "./garmin-record-repository.js";

export class StoreGarminRecords {
  constructor(
    private readonly records: GarminRecordRepository,
    private readonly clock: Clock,
  ) {}

  dailySummaries(
    summaries: readonly GarminDailySummary[],
  ): Promise<UpsertCounts> {
    return this.records.upsertDailySummaries(summaries, this.clock.now());
  }

  sleeps(sleeps: readonly GarminSleep[]): Promise<UpsertCounts> {
    return this.records.upsertSleeps(sleeps, this.clock.now());
  }

  activities(activities: readonly GarminActivity[]): Promise<UpsertCounts> {
    return this.records.upsertActivities(activities, this.clock.now());
  }

  async all(records: GarminRecords): Promise<GarminSyncCounts> {
    return {
      dailySummaries: await this.dailySummaries(records.dailySummaries),
      sleep: await this.sleeps(records.sleeps),
      activities: await this.activities(records.activities),
    };
  }
}
