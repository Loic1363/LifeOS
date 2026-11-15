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
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";

export class GetRecords {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly garminRecords: GarminRecordRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<Records> {
    const now = today(this.clock);
    const nights = bestSleepWindow(now);
    const [activities, sleeps, loggedDates] = await Promise.all([
      this.garminRecords.findActivities(RECORDS_EARLIEST_DATE, now),
      this.garminRecords.findSleeps(nights.from, nights.to),
      this.dayLogs.listLoggedDates(),
    ]);
    return {
      longestRun: longestRun(activities),
      bestSleep: bestSleep(sleeps, now),
      longestStreak: longestStreak(computeStreak(loggedDates, now)),
    };
  }
}
