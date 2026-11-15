import { type Streak, computeStreak } from "../../domain/day/streak.js";
import type { Clock } from "../clock.js";
import { today } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";

export class GetStreak {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<Streak> {
    const loggedDates = await this.dayLogs.listLoggedDates();
    return computeStreak(loggedDates, today(this.clock));
  }
}
