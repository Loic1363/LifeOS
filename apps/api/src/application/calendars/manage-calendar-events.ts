import {
  type CalendarEvent,
  type EventDetails,
  type EventDraft,
  createEventDetails,
} from "../../domain/calendars/event.js";
import { InvalidInputError, invalidInput } from "../invalid-input-error.js";
import type { CalendarEventRepository } from "./calendar-event-repository.js";
import type { CalendarRepository } from "./calendar-repository.js";

export class ManageCalendarEvents {
  constructor(
    private readonly events: CalendarEventRepository,
    private readonly calendars: CalendarRepository,
  ) {}

  find(id: number): Promise<CalendarEvent | null> {
    return this.events.find(id);
  }

  async add(draft: EventDraft): Promise<CalendarEvent> {
    return this.events.add(await this.requireDetails(draft));
  }

  async update(id: number, draft: EventDraft): Promise<CalendarEvent | null> {
    return this.events.update(id, await this.requireDetails(draft));
  }

  remove(id: number): Promise<boolean> {
    return this.events.remove(id);
  }

  private async requireDetails(draft: EventDraft): Promise<EventDetails> {
    const created = createEventDetails(draft);
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    if ((await this.calendars.find(created.value.calendarId)) === null) {
      throw invalidInput(
        ["calendarId"],
        "must be the identifier of an existing calendar",
      );
    }
    return created.value;
  }
}
