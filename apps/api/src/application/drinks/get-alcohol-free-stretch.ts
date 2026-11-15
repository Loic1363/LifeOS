import {
  type AlcoholFreeStretch,
  alcoholFreeStretch,
} from "../../domain/day/alcohol-free-stretch.js";
import { alcoholicDrinkInstants } from "../../domain/day/drink-instants.js";
import type { Clock } from "../clock.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";

export class GetAlcoholFreeStretch {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<AlcoholFreeStretch> {
    const days = await this.dayLogs.listDaysWithAlcohol();
    return alcoholFreeStretch(
      days.flatMap(alcoholicDrinkInstants),
      this.clock.now(),
    );
  }
}
