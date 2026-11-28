import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type NoDrinkLogged,
  type OriginStretch,
  alcoholFreeStretchSince,
} from "../../domain/day/alcohol-free-stretch.js";
import {
  alcoholicDrinkInstants,
  lastDrinkDay,
} from "../../domain/day/drink-instants.js";
import type { Clock } from "../clock.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import {
  NEVER_RESET,
  type TrackingStartReader,
} from "../fresh-start/tracking-start-reader.js";

export interface DatedCountingStretch extends OriginStretch {
  readonly lastDrinkDay: CalendarDate | null;
}

export type AlcoholFreeStretchView = NoDrinkLogged | DatedCountingStretch;

export class GetAlcoholFreeStretch {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
    private readonly trackingStart: TrackingStartReader = NEVER_RESET,
  ) {}

  async execute(): Promise<AlcoholFreeStretchView> {
    const [days, start] = await Promise.all([
      this.dayLogs.listDaysWithAlcohol(),
      this.trackingStart.load(),
    ]);
    const now = this.clock.now();
    const stretch = alcoholFreeStretchSince(
      days.flatMap(alcoholicDrinkInstants),
      now,
      start?.resetAt ?? null,
    );
    if (stretch.state === "no_data") {
      return stretch;
    }
    if (stretch.countedFrom === "fresh_start") {
      return { ...stretch, lastDrinkDay: null };
    }
    const day = lastDrinkDay(days, now);
    return day === null
      ? { state: "no_data" }
      : { ...stretch, lastDrinkDay: day };
  }
}
