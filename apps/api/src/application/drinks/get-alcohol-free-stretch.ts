import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type CountingStretch,
  type NoDrinkLogged,
  alcoholFreeStretch,
} from "../../domain/day/alcohol-free-stretch.js";
import {
  alcoholicDrinkInstants,
  lastDrinkDay,
} from "../../domain/day/drink-instants.js";
import type { Clock } from "../clock.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";

export interface DatedCountingStretch extends CountingStretch {
  readonly lastDrinkDay: CalendarDate;
}

export type AlcoholFreeStretchView = NoDrinkLogged | DatedCountingStretch;

export class GetAlcoholFreeStretch {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<AlcoholFreeStretchView> {
    const days = await this.dayLogs.listDaysWithAlcohol();
    const now = this.clock.now();
    const stretch = alcoholFreeStretch(
      days.flatMap(alcoholicDrinkInstants),
      now,
    );
    const day = lastDrinkDay(days, now);
    return stretch.state === "no_data" || day === null
      ? { state: "no_data" }
      : { ...stretch, lastDrinkDay: day };
  }
}
