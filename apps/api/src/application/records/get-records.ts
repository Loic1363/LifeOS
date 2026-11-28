import { computeStreak } from "../../domain/day/streak.js";
import {
  RECORDS_EARLIEST_DATE,
  type Records,
  bestSleep,
  bestSleepWindow,
  longestRun,
  longestStreak,
} from "../../domain/records/records.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import { countedLoggedDates } from "../day-log/get-streak.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
} from "../fresh-start/tracking-start-reader.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";

export class GetRecords {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly garminRecords: GarminRecordRepository,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(): Promise<Records> {
    const now = today(this.clock);
    const nights = bestSleepWindow(now);
    const [activities, sleeps, loggedDates] = await Promise.all([
      this.garminRecords.findActivities(RECORDS_EARLIEST_DATE, now),
      this.garminRecords.findSleeps(nights.from, nights.to),
      countedLoggedDates(this.dayLogs, this.trackingStart),
    ]);
    return {
      longestRun: longestRun(activities),
      bestSleep: bestSleep(sleeps, now),
      longestStreak: longestStreak(computeStreak(loggedDates, now)),
    };
  }
}
