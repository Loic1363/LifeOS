import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { DayLog } from "../../domain/day/day-log.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";

export interface DayLogRepository {
  find(date: CalendarDate): Promise<DayLog | null>;
  findRange(from: CalendarDate, to: CalendarDate): Promise<readonly DayLog[]>;
  save(day: DayLog): Promise<DayLog>;
  remove(date: CalendarDate): Promise<void>;
  listLoggedDates(): Promise<readonly CalendarDate[]>;
  listDaysWithAlcohol(): Promise<readonly DayLog[]>;
  findLatestWeightBefore(date: CalendarDate): Promise<number | null>;
  listWeights(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly LoggedWeight[]>;
  findFirstWeight(): Promise<LoggedWeight | null>;
  findLastWeight(): Promise<LoggedWeight | null>;
  findLastRealWeight(): Promise<LoggedWeight | null>;
  findLastAlcoholicDrinkOnOrBefore(
    date: CalendarDate,
  ): Promise<CalendarDate | null>;
}

export const DAY_LOG_REPOSITORY = Symbol("DayLogRepository");
