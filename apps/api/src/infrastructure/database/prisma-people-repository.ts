import type { PeopleRepository } from "../../application/people/people-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { Person } from "../../domain/people/person.js";
import type { SocialOuting } from "../../domain/social/social-outing.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export class PrismaPeopleRepository implements PeopleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(): Promise<readonly Person[]> {
    return this.prisma.person.findMany({
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    });
  }

  async listOutingsThrough(to: CalendarDate): Promise<readonly SocialOuting[]> {
    const rows = await this.prisma.outing.findMany({
      where: { dayDate: { lte: toDateColumn(to) } },
      orderBy: [{ dayDate: "asc" }, { position: "asc" }],
      select: {
        dayDate: true,
        position: true,
        description: true,
        startMinute: true,
        endMinute: true,
        people: {
          orderBy: { position: "asc" },
          select: { person: { select: { id: true, name: true } } },
        },
      },
    });
    return rows.map((row) => ({
      date: fromDateColumn(row.dayDate),
      position: row.position,
      description: row.description,
      startMinute: row.startMinute,
      endMinute: row.endMinute,
      people: row.people.map(({ person }) => person),
    }));
  }
}
