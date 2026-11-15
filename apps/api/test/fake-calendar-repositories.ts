import type { CalendarEventRepository } from "../src/application/calendars/calendar-event-repository.js";
import type {
  CalendarRepository,
  CalendarWithEventCount,
} from "../src/application/calendars/calendar-repository.js";
import {
  type CalendarDate,
  compareCalendarDates,
} from "../src/domain/calendar/calendar-date.js";
import type {
  CalendarEvent,
  EventDetails,
} from "../src/domain/calendars/event.js";
import {
  type CalendarDetails,
  DEFAULT_CALENDAR,
  type UserCalendar,
} from "../src/domain/calendars/user-calendar.js";

export class FakeCalendarEventRepository implements CalendarEventRepository {
  private readonly stored = new Map<number, CalendarEvent>();
  private nextId = 1;

  find(id: number): Promise<CalendarEvent | null> {
    return Promise.resolve(this.stored.get(id) ?? null);
  }

  add(details: EventDetails): Promise<CalendarEvent> {
    const event = { ...details, id: this.nextId };
    this.nextId += 1;
    this.stored.set(event.id, event);
    return Promise.resolve(event);
  }

  update(id: number, details: EventDetails): Promise<CalendarEvent | null> {
    if (!this.stored.has(id)) {
      return Promise.resolve(null);
    }
    const event = { ...details, id };
    this.stored.set(id, event);
    return Promise.resolve(event);
  }

  remove(id: number): Promise<boolean> {
    return Promise.resolve(this.stored.delete(id));
  }

  findPossiblyBetween(
    _from: CalendarDate,
    to: CalendarDate,
    calendarIds: readonly number[],
  ): Promise<readonly CalendarEvent[]> {
    return Promise.resolve(
      this.all().filter(
        (event) =>
          calendarIds.includes(event.calendarId) &&
          compareCalendarDates(event.startDate, to) <= 0,
      ),
    );
  }

  count(): Promise<number> {
    return Promise.resolve(this.stored.size);
  }

  all(): readonly CalendarEvent[] {
    return [...this.stored.values()];
  }

  removeOfCalendar(calendarId: number): void {
    for (const event of this.all()) {
      if (event.calendarId === calendarId) {
        this.stored.delete(event.id);
      }
    }
  }
}

export class FakeCalendarRepository implements CalendarRepository {
  private readonly stored = new Map<number, UserCalendar>();
  private nextId = 1;

  constructor(
    private readonly events: FakeCalendarEventRepository = new FakeCalendarEventRepository(),
    others: readonly CalendarDetails[] = [],
  ) {
    this.insert(DEFAULT_CALENDAR, true);
    for (const details of others) {
      this.insert(details, false);
    }
  }

  private insert(details: CalendarDetails, isDefault: boolean): UserCalendar {
    const calendar = { ...details, id: this.nextId, isDefault };
    this.nextId += 1;
    this.stored.set(calendar.id, calendar);
    return calendar;
  }

  list(): Promise<readonly CalendarWithEventCount[]> {
    return Promise.resolve(
      [...this.stored.values()].map((calendar) => ({
        ...calendar,
        eventCount: this.events
          .all()
          .filter((event) => event.calendarId === calendar.id).length,
      })),
    );
  }

  find(id: number): Promise<UserCalendar | null> {
    return Promise.resolve(this.stored.get(id) ?? null);
  }

  add(details: CalendarDetails): Promise<UserCalendar> {
    return Promise.resolve(this.insert(details, false));
  }

  update(id: number, details: CalendarDetails): Promise<UserCalendar | null> {
    const current = this.stored.get(id);
    if (current === undefined) {
      return Promise.resolve(null);
    }
    const calendar = { ...details, id, isDefault: current.isDefault };
    this.stored.set(id, calendar);
    return Promise.resolve(calendar);
  }

  removeWithEvents(id: number): Promise<boolean> {
    if (this.stored.get(id)?.isDefault !== false) {
      return Promise.resolve(false);
    }
    this.events.removeOfCalendar(id);
    return Promise.resolve(this.stored.delete(id));
  }

  keepOnlyDefault(details: CalendarDetails): Promise<UserCalendar> {
    const kept = [...this.stored.values()].find(
      (calendar) => calendar.isDefault,
    );
    for (const id of [...this.stored.keys()]) {
      this.events.removeOfCalendar(id);
    }
    this.stored.clear();
    const calendar = {
      ...details,
      id: kept?.id ?? this.nextId,
      isDefault: true,
    };
    this.stored.set(calendar.id, calendar);
    return Promise.resolve(calendar);
  }
}
