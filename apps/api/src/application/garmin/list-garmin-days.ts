import { type GarminDay, garminDays } from "../../domain/garmin/garmin-day.js";
import type { Clock } from "../clock.js";
import { requireDayRange } from "../day-log/day-date.js";
import type { GarminRecordRepository } from "./garmin-record-repository.js";

export const GARMIN_DAY_RANGE_MAX_DAYS = 366;

export class ListGarminDays {
  constructor(
    private readonly records: GarminRecordRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    fromText: string,
    toText: string,
  ): Promise<readonly GarminDay[]> {
    const { from, to } = requireDayRange(
      fromText,
      toText,
      this.clock,
      GARMIN_DAY_RANGE_MAX_DAYS,
    );
    const [summaries, sleeps, activities] = await Promise.all([
      this.records.findDailySummaries(from, to),
      this.records.findSleeps(from, to),
      this.records.findActivities(from, to),
    ]);
    return garminDays(from, to, summaries, sleeps, activities);
  }
}
