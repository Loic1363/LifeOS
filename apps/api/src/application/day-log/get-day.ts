import { emptyDayLog } from "../../domain/day/day-log.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "./day-date.js";
import type { DayLogRepository } from "./day-log-repository.js";
import { type DayView, toDayView } from "./day-view.js";

export class GetDay {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<DayView> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    const stored = await this.dayLogs.find(date);
    return toDayView(stored ?? emptyDayLog(date));
  }
}
