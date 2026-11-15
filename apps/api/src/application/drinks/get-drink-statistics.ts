import {
  type DrinkStatistics,
  drinkStatistics,
  statisticsRange,
} from "../../domain/day/drink-statistics.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";

export class GetDrinkStatistics {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText: string): Promise<DrinkStatistics> {
    const date = requirePastOrPresentDate(dateText, this.clock);
    const range = statisticsRange(date);
    const [days, lastAlcoholicDrinkDate] = await Promise.all([
      this.dayLogs.findRange(range.from, range.to),
      this.dayLogs.findLastAlcoholicDrinkOnOrBefore(date),
    ]);
    return drinkStatistics({ date, days, lastAlcoholicDrinkDate });
  }
}
