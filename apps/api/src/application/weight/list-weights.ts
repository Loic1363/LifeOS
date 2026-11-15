import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import type { Clock } from "../clock.js";
import { requireDayRange } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";

export const WEIGHT_RANGE_MAX_DAYS = 3653;

export class ListWeights {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    fromText: string,
    toText: string,
  ): Promise<readonly LoggedWeight[]> {
    const { from, to } = requireDayRange(
      fromText,
      toText,
      this.clock,
      WEIGHT_RANGE_MAX_DAYS,
    );
    return this.dayLogs.listWeights(from, to);
  }
}
