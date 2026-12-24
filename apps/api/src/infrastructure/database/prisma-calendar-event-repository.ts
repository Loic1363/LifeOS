import type { CalendarEventRepository } from "../../application/calendars/calendar-event-repository.js";
import {
  type CalendarDate,
  addDays,
} from "../../domain/calendar/calendar-date.js";
import {
  type CalendarEvent,
  EVENT_MAX_SPAN_DAYS,
  type EventDetails,
} from "../../domain/calendars/event.js";
import type {
  Recurrence,
  RecurrenceFrequency,
} from "../../domain/calendars/recurrence.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

interface EventRow {
  readonly id: number;
  readonly calendarId: number;
  readonly title: string;
  readonly notes: string | null;
  readonly allDay: boolean;
  readonly dayOff: boolean;
  readonly startDate: Date;
  readonly startMinute: number | null;
  readonly endDate: Date;
  readonly endMinute: number | null;
  readonly recurrenceFrequency: RecurrenceFrequency | null;
  readonly recurrenceInterval: number | null;
  readonly recurrenceUntil: Date | null;
}

function recurrenceOf(row: EventRow): Recurrence | null {
  if (row.recurrenceFrequency === null || row.recurrenceInterval === null) {
    return null;
  }
  return {
    frequency: row.recurrenceFrequency,
    interval: row.recurrenceInterval,
    until:
      row.recurrenceUntil === null ? null : fromDateColumn(row.recurrenceUntil),
  };
}

function toCalendarEvent(row: EventRow): CalendarEvent {
  return {
    id: row.id,
    calendarId: row.calendarId,
    title: row.title,
    notes: row.notes,
    allDay: row.allDay,
    dayOff: row.dayOff,
    startDate: fromDateColumn(row.startDate),
    startMinute: row.startMinute,
    endDate: fromDateColumn(row.endDate),
    endMinute: row.endMinute,
    recurrence: recurrenceOf(row),
  };
}

function eventColumns(details: EventDetails) {
  const { recurrence } = details;
  return {
    calendarId: details.calendarId,
    title: details.title,
    notes: details.notes,
    allDay: details.allDay,
    dayOff: details.dayOff,
    startDate: toDateColumn(details.startDate),
    startMinute: details.startMinute,
    endDate: toDateColumn(details.endDate),
    endMinute: details.endMinute,
    recurrenceFrequency: recurrence?.frequency ?? null,
    recurrenceInterval: recurrence?.interval ?? null,
    recurrenceUntil:
      recurrence?.until == null ? null : toDateColumn(recurrence.until),
  };
}

export class PrismaCalendarEventRepository implements CalendarEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async find(id: number): Promise<CalendarEvent | null> {
    const row = await this.prisma.calendarEvent.findUnique({ where: { id } });
    return row === null ? null : toCalendarEvent(row);
  }

  async add(details: EventDetails): Promise<CalendarEvent> {
    return toCalendarEvent(
      await this.prisma.calendarEvent.create({ data: eventColumns(details) }),
    );
  }

  async update(
    id: number,
    details: EventDetails,
  ): Promise<CalendarEvent | null> {
    const updated = await this.prisma.calendarEvent.updateMany({
      where: { id },
      data: eventColumns(details),
    });
    return updated.count === 0 ? null : this.find(id);
  }

  async remove(id: number): Promise<boolean> {
    const removed = await this.prisma.calendarEvent.deleteMany({
      where: { id },
    });
    return removed.count > 0;
  }

  async findPossiblyBetween(
    from: CalendarDate,
    to: CalendarDate,
    calendarIds: readonly number[],
  ): Promise<readonly CalendarEvent[]> {
    const earliestSeriesEnd = toDateColumn(addDays(from, -EVENT_MAX_SPAN_DAYS));
    const rows = await this.prisma.calendarEvent.findMany({
      where: {
        calendarId: { in: [...calendarIds] },
        startDate: { lte: toDateColumn(to) },
        OR: [
          {
            recurrenceFrequency: null,
            endDate: { gte: toDateColumn(from) },
          },
          {
            recurrenceFrequency: { not: null },
            OR: [
              { recurrenceUntil: null },
              { recurrenceUntil: { gte: earliestSeriesEnd } },
            ],
          },
        ],
      },
      orderBy: [{ startDate: "asc" }, { id: "asc" }],
    });
    return rows.map(toCalendarEvent);
  }

  count(): Promise<number> {
    return this.prisma.calendarEvent.count();
  }
}
