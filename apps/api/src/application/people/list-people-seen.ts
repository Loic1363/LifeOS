import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  type PeopleSeenWindow,
  type PersonSeen,
  peopleSeen,
  peopleSeenWindowEndingOn,
} from "../../domain/people/people-seen.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";

export interface PeopleSeenView {
  readonly window: PeopleSeenWindow;
  readonly people: readonly PersonSeen[];
}

export class ListPeopleSeen {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText?: string): Promise<PeopleSeenView> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    const window = peopleSeenWindowEndingOn(date);
    const days = await this.dayLogs.findRange(window.from, window.to);
    return { window, people: peopleSeen(days, window) };
  }
}
