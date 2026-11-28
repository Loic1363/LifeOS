import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { type Streak, computeStreak } from "../../domain/day/streak.js";
import { isCounted } from "../../domain/fresh-start/counted-history.js";
import type { Clock } from "../clock.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
  countedFrom,
} from "../fresh-start/tracking-start-reader.js";
import { today } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";

export async function countedLoggedDates(
  dayLogs: Pick<DayLogRepository, "listLoggedDates">,
  trackingStart: TrackingStartReader,
): Promise<readonly CalendarDate[]> {
  const [loggedDates, start] = await Promise.all([
    dayLogs.listLoggedDates(),
    countedFrom(trackingStart),
  ]);
  return start === null
    ? loggedDates
    : loggedDates.filter((date) => isCounted(date, start));
}

export class GetStreak {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(): Promise<Streak> {
    const loggedDates = await countedLoggedDates(
      this.dayLogs,
      this.trackingStart,
    );
    return computeStreak(loggedDates, today(this.clock));
  }
}
