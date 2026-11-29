import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { categoryStarts } from "../../domain/fresh-start/reset-categories.js";
import type { FreshStartRepository } from "../fresh-start/fresh-start-repository.js";
import type { PlanHistoryStart } from "./plan-timelines.js";

export class PlanHistorySinceLastReset implements PlanHistoryStart {
  constructor(
    private readonly resets: Pick<FreshStartRepository, "listResets">,
  ) {}

  async load(): Promise<CalendarDate | null> {
    return categoryStarts(await this.resets.listResets()).plans;
  }
}
