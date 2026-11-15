import type { GarminActivity } from "../../domain/garmin/garmin-records.js";
import { isRun } from "../../domain/garmin/runs.js";
import type { Clock } from "../clock.js";
import { requireDayRange } from "../day-log/day-date.js";
import type { GarminRecordRepository } from "./garmin-record-repository.js";

export const GARMIN_ACTIVITY_RANGE_MAX_DAYS = 366;

export class ListGarminActivities {
  constructor(
    private readonly records: GarminRecordRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    fromText: string,
    toText: string,
    runsOnly: boolean,
  ): Promise<readonly GarminActivity[]> {
    const { from, to } = requireDayRange(
      fromText,
      toText,
      this.clock,
      GARMIN_ACTIVITY_RANGE_MAX_DAYS,
    );
    const activities = await this.records.findActivities(from, to);
    return runsOnly
      ? activities.filter((activity) => isRun(activity.typeKey))
      : activities;
  }
}
