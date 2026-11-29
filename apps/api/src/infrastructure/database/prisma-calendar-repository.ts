import type {
  CalendarRepository,
  CalendarWithEventCount,
} from "../../application/calendars/calendar-repository.js";
import type { CalendarColor } from "../../domain/calendars/calendar-color.js";
import type {
  CalendarDetails,
  UserCalendar,
} from "../../domain/calendars/user-calendar.js";
import type { PrismaClient } from "./generated/prisma/client.js";

interface CalendarRow {
  readonly id: number;
  readonly name: string;
  readonly color: CalendarColor;
  readonly visible: boolean;
  readonly includesBelgianHolidays: boolean;
  readonly includesRuns: boolean;
  readonly includesOutings: boolean;
  readonly includesWorkouts: boolean;
  readonly includesPlans: boolean;
  readonly isDefault: boolean | null;
}

const FIRST_POSITION = 0;
const NOT_DEFAULT = null;

function toUserCalendar(row: CalendarRow): UserCalendar {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    visible: row.visible,
    sources: {
      belgianHolidays: row.includesBelgianHolidays,
      runs: row.includesRuns,
      outings: row.includesOutings,
      workouts: row.includesWorkouts,
      plans: row.includesPlans,
    },
    isDefault: row.isDefault === true,
  };
}

function calendarColumns(details: CalendarDetails) {
  return {
    name: details.name,
    color: details.color,
    visible: details.visible,
    includesBelgianHolidays: details.sources.belgianHolidays,
    includesRuns: details.sources.runs,
    includesOutings: details.sources.outings,
    includesWorkouts: details.sources.workouts,
    includesPlans: details.sources.plans,
  };
}

export class PrismaCalendarRepository implements CalendarRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly CalendarWithEventCount[]> {
    const rows = await this.prisma.calendar.findMany({
      orderBy: [{ position: "asc" }, { id: "asc" }],
      include: { _count: { select: { events: true } } },
    });
    return rows.map((row) => ({
      ...toUserCalendar(row),
      eventCount: row._count.events,
    }));
  }

  async find(id: number): Promise<UserCalendar | null> {
    const row = await this.prisma.calendar.findUnique({ where: { id } });
    return row === null ? null : toUserCalendar(row);
  }

  async add(details: CalendarDetails): Promise<UserCalendar> {
    const row = await this.prisma.$transaction(async (transaction) => {
      const last = await transaction.calendar.aggregate({
        _max: { position: true },
      });
      return transaction.calendar.create({
        data: {
          ...calendarColumns(details),
          position: (last._max.position ?? FIRST_POSITION - 1) + 1,
        },
      });
    });
    return toUserCalendar(row);
  }

  async update(
    id: number,
    details: CalendarDetails,
  ): Promise<UserCalendar | null> {
    const updated = await this.prisma.calendar.updateMany({
      where: { id },
      data: calendarColumns(details),
    });
    return updated.count === 0 ? null : this.find(id);
  }

  async removeWithEvents(id: number): Promise<boolean> {
    const removed = await this.prisma.calendar.deleteMany({
      where: { id, isDefault: NOT_DEFAULT },
    });
    return removed.count > 0;
  }

  async keepOnlyDefault(details: CalendarDetails): Promise<UserCalendar> {
    const row = await this.prisma.$transaction(async (transaction) => {
      await transaction.calendarEvent.deleteMany();
      await transaction.calendar.deleteMany({
        where: { isDefault: NOT_DEFAULT },
      });
      const columns = { ...calendarColumns(details), position: FIRST_POSITION };
      return transaction.calendar.upsert({
        where: { isDefault: true },
        create: { ...columns, isDefault: true },
        update: columns,
      });
    });
    return toUserCalendar(row);
  }
}
