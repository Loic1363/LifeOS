import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";

export class ClearDay {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<void> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    await this.dayLogs.remove(date);
  }
}
