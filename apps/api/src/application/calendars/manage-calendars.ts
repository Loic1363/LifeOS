import {
  AUTOMATIC_SOURCES,
  type AutomaticSource,
} from "../../domain/calendars/automatic-sources.js";
import {
  type CalendarDraft,
  canBeDeleted,
  createCalendarDetails,
} from "../../domain/calendars/user-calendar.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type {
  CalendarRepository,
  CalendarWithEventCount,
} from "./calendar-repository.js";

export interface CalendarList {
  readonly calendars: readonly CalendarWithEventCount[];
  readonly sources: readonly AutomaticSource[];
}

export type CalendarRemoval = "removed" | "unknown" | "default";

export class ManageCalendars {
  constructor(private readonly calendars: CalendarRepository) {}

  async list(): Promise<CalendarList> {
    return {
      calendars: await this.calendars.list(),
      sources: AUTOMATIC_SOURCES,
    };
  }

  async add(draft: CalendarDraft): Promise<CalendarWithEventCount> {
    const created = createCalendarDetails(draft);
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    return { ...(await this.calendars.add(created.value)), eventCount: 0 };
  }

  async update(
    id: number,
    draft: CalendarDraft,
  ): Promise<CalendarWithEventCount | null> {
    const created = createCalendarDetails(draft);
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    const updated = await this.calendars.update(id, created.value);
    if (updated === null) {
      return null;
    }
    const stored = (await this.calendars.list()).find(
      (calendar) => calendar.id === id,
    );
    return stored ?? null;
  }

  async remove(id: number): Promise<CalendarRemoval> {
    const calendar = await this.calendars.find(id);
    if (calendar === null) {
      return "unknown";
    }
    if (!canBeDeleted(calendar)) {
      return "default";
    }
    return (await this.calendars.removeWithEvents(id)) ? "removed" : "unknown";
  }
}
