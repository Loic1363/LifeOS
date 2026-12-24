import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import {
  EVERY_SOURCE_INCLUDED,
  NO_SOURCE_INCLUDED,
} from "../../domain/calendars/automatic-sources.js";
import type { EventDetails } from "../../domain/calendars/event.js";
import {
  type CalendarDetails,
  DEFAULT_CALENDAR,
} from "../../domain/calendars/user-calendar.js";
import { toDateColumn } from "./calendar-date-column.js";
import { PrismaCalendarEventRepository } from "./prisma-calendar-event-repository.js";
import { PrismaCalendarRepository } from "./prisma-calendar-repository.js";

const prisma = createTestPrismaClient();
const calendars = new PrismaCalendarRepository(prisma);
const events = new PrismaCalendarEventRepository(prisma);

const DEFAULT_ID = 1;
const PERSONAL: CalendarDetails = {
  name: "Family",
  color: "heart",
  visible: true,
  sources: EVERY_SOURCE_INCLUDED,
};
const WORK: CalendarDetails = {
  name: "Work",
  color: "drinks",
  visible: true,
  sources: EVERY_SOURCE_INCLUDED,
};
const DEFAULT_ROW = {
  ...DEFAULT_CALENDAR,
  id: DEFAULT_ID,
  isDefault: true,
};

function day(month: number, dayOfMonth: number, year = 2026): CalendarDate {
  return unsafeCalendarDate(year, month, dayOfMonth);
}

function meeting(
  calendarId: number,
  overrides: Partial<EventDetails> = {},
): EventDetails {
  return {
    calendarId,
    title: "Team meeting",
    notes: null,
    allDay: false,
    dayOff: false,
    startDate: day(11, 16),
    startMinute: 600,
    endDate: day(11, 16),
    endMinute: 660,
    recurrence: null,
    ...overrides,
  };
}

function eventRow(calendarId: number, overrides: Record<string, unknown> = {}) {
  return {
    calendarId,
    title: "Team meeting",
    allDay: false,
    startDate: toDateColumn(day(11, 16)),
    startMinute: 600,
    endDate: toDateColumn(day(11, 16)),
    endMinute: 660,
    ...overrides,
  };
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaCalendarRepository", () => {
  it("starts with the default calendar alone, with every source", async () => {
    expect(await calendars.list()).toEqual([{ ...DEFAULT_ROW, eventCount: 0 }]);
    expect(await calendars.find(DEFAULT_ID)).toEqual(DEFAULT_ROW);
  });

  it("lists the default calendar first, then the others in the order they were added, with their event counts", async () => {
    const personal = await calendars.add(PERSONAL);
    const work = await calendars.add(WORK);
    await events.add(meeting(work.id));
    await events.add(meeting(work.id, { title: "Review" }));

    expect(await calendars.list()).toEqual([
      { ...DEFAULT_ROW, eventCount: 0 },
      { ...PERSONAL, id: personal.id, isDefault: false, eventCount: 0 },
      { ...WORK, id: work.id, isDefault: false, eventCount: 2 },
    ]);
  });

  it("appends a new calendar after the last one, even after a removal", async () => {
    const personal = await calendars.add(PERSONAL);
    const work = await calendars.add(WORK);
    await calendars.removeWithEvents(personal.id);
    const sports = await calendars.add({ ...PERSONAL, name: "Sports" });

    expect((await calendars.list()).map((calendar) => calendar.id)).toEqual([
      DEFAULT_ID,
      work.id,
      sports.id,
    ]);
  });

  it("renames, recolours and hides a calendar", async () => {
    const work = await calendars.add(WORK);
    const changed: CalendarDetails = {
      ...WORK,
      name: "Office",
      color: "body",
      visible: false,
    };

    expect(await calendars.update(work.id, changed)).toEqual({
      ...changed,
      id: work.id,
      isDefault: false,
    });
    expect(await calendars.find(work.id)).toMatchObject({ name: "Office" });
  });

  it("stores each source switch of a calendar on its own", async () => {
    const work = await calendars.add({
      ...WORK,
      sources: { ...EVERY_SOURCE_INCLUDED, runs: false },
    });

    expect((await calendars.find(work.id))?.sources).toEqual({
      belgianHolidays: true,
      runs: false,
      outings: true,
      workouts: true,
    });

    await calendars.update(work.id, {
      ...WORK,
      sources: { ...NO_SOURCE_INCLUDED, runs: true },
    });

    expect((await calendars.find(work.id))?.sources).toEqual({
      belgianHolidays: false,
      runs: true,
      outings: false,
      workouts: false,
    });
    expect((await calendars.find(DEFAULT_ID))?.sources).toEqual(
      EVERY_SOURCE_INCLUDED,
    );
  });

  it("renames and recolours the default calendar, which stays the default", async () => {
    const changed: CalendarDetails = {
      ...DEFAULT_CALENDAR,
      name: "Home",
      color: "body",
    };

    expect(await calendars.update(DEFAULT_ID, changed)).toEqual({
      ...changed,
      id: DEFAULT_ID,
      isDefault: true,
    });
  });

  it("answers with nothing for a calendar that does not exist", async () => {
    expect(await calendars.find(404)).toBeNull();
    expect(await calendars.update(404, WORK)).toBeNull();
    expect(await calendars.removeWithEvents(404)).toBe(false);
  });

  it("removes a calendar with its events and keeps the other events", async () => {
    const work = await calendars.add(WORK);
    await events.add(meeting(work.id));
    await events.add(meeting(work.id, { title: "Review" }));
    const kept = await events.add(meeting(DEFAULT_ID, { title: "Dentist" }));

    expect(await calendars.removeWithEvents(work.id)).toBe(true);

    expect(await calendars.find(work.id)).toBeNull();
    expect(await events.count()).toBe(1);
    expect(await events.find(kept.id)).toMatchObject({ title: "Dentist" });
  });

  it("never removes the default calendar, nor its events", async () => {
    await events.add(meeting(DEFAULT_ID));

    expect(await calendars.removeWithEvents(DEFAULT_ID)).toBe(false);

    expect(await calendars.find(DEFAULT_ID)).toEqual(DEFAULT_ROW);
    expect(await events.count()).toBe(1);
  });

  it("keeps only the default calendar, as described, without any event", async () => {
    const work = await calendars.add(WORK);
    await events.add(meeting(work.id));
    await events.add(meeting(DEFAULT_ID));
    await calendars.update(DEFAULT_ID, {
      name: "Home",
      color: "body",
      visible: false,
      sources: NO_SOURCE_INCLUDED,
    });

    expect(await calendars.keepOnlyDefault(DEFAULT_CALENDAR)).toEqual(
      DEFAULT_ROW,
    );

    expect(await calendars.list()).toEqual([{ ...DEFAULT_ROW, eventCount: 0 }]);
    expect(await events.count()).toBe(0);
  });

  it("creates the default calendar when the database has none", async () => {
    await prisma.calendar.deleteMany();

    const created = await calendars.keepOnlyDefault(DEFAULT_CALENDAR);

    expect(created).toEqual({ ...DEFAULT_ROW, id: created.id });
    expect(await calendars.list()).toHaveLength(1);
  });

  it("refuses a second default calendar in the database itself", async () => {
    await expect(
      prisma.calendar.create({
        data: { name: "Second", color: "body", position: 1, isDefault: true },
      }),
    ).rejects.toThrow();
  });

  it("refuses a default flag that is false in the database itself", async () => {
    await expect(
      prisma.calendar.create({
        data: { name: "Second", color: "body", position: 1, isDefault: false },
      }),
    ).rejects.toThrow();
  });

  it.each(["", "   "])(
    "refuses the calendar name %j in the database itself",
    async (name) => {
      await expect(
        prisma.calendar.create({ data: { name, color: "body", position: 0 } }),
      ).rejects.toThrow();
    },
  );

  it("refuses a negative position in the database itself", async () => {
    await expect(
      prisma.calendar.create({
        data: { name: "Family", color: "body", position: -1 },
      }),
    ).rejects.toThrow();
  });
});

describe("PrismaCalendarEventRepository", () => {
  it("round trips a timed event with its recurrence", async () => {
    const work = await calendars.add(WORK);
    const details = meeting(work.id, {
      notes: "Room 2",
      recurrence: { frequency: "weekly", interval: 2, until: day(6, 30, 2027) },
    });

    const added = await events.add(details);

    expect(added).toEqual({ ...details, id: added.id });
    expect(await events.find(added.id)).toEqual(added);
  });

  it("round trips an all-day day off of several days", async () => {
    const personal = await calendars.add(PERSONAL);
    const trip: EventDetails = {
      calendarId: personal.id,
      title: "Trip",
      notes: null,
      allDay: true,
      dayOff: true,
      startDate: day(11, 20),
      startMinute: null,
      endDate: day(11, 22),
      endMinute: null,
      recurrence: { frequency: "yearly", interval: 1, until: null },
    };

    const added = await events.add(trip);

    expect(await events.find(added.id)).toEqual({ ...trip, id: added.id });
  });

  it("stores the dates as those exact dates in the database", async () => {
    const work = await calendars.add(WORK);
    await events.add(meeting(work.id, { endDate: day(11, 17), endMinute: 0 }));

    const rows = await prisma.$queryRaw<{ starts: string; ends: string }[]>`
      SELECT to_char("start_date", 'YYYY-MM-DD') AS starts,
             to_char("end_date", 'YYYY-MM-DD') AS ends
      FROM "calendar_event"
    `;

    expect(rows).toEqual([{ starts: "2026-11-16", ends: "2026-11-17" }]);
  });

  it("replaces a whole event, and clears its recurrence", async () => {
    const work = await calendars.add(WORK);
    const personal = await calendars.add(PERSONAL);
    const added = await events.add(
      meeting(work.id, {
        recurrence: { frequency: "daily", interval: 1, until: null },
      }),
    );
    const replaced = meeting(personal.id, {
      title: "Lunch",
      startMinute: 720,
      endMinute: 780,
    });

    expect(await events.update(added.id, replaced)).toEqual({
      ...replaced,
      id: added.id,
    });
  });

  it("answers with nothing for an event that does not exist", async () => {
    const work = await calendars.add(WORK);

    expect(await events.find(404)).toBeNull();
    expect(await events.update(404, meeting(work.id))).toBeNull();
    expect(await events.remove(404)).toBe(false);
  });

  it("removes one event", async () => {
    const work = await calendars.add(WORK);
    const added = await events.add(meeting(work.id));

    expect(await events.remove(added.id)).toBe(true);
    expect(await events.count()).toBe(0);
  });

  it("finds the events that may occur in a range, for the calendars asked", async () => {
    const work = await calendars.add(WORK);
    const personal = await calendars.add(PERSONAL);
    const single = (title: string, start: CalendarDate, end = start) =>
      events.add(meeting(work.id, { title, startDate: start, endDate: end }));
    await single("Before the range", day(11, 8));
    await single("Ends in the range", day(11, 8), day(11, 9));
    await single("In the range", day(11, 12));
    await single("After the range", day(11, 16));
    await events.add(
      meeting(work.id, {
        title: "Old series still running",
        startDate: day(1, 5, 2020),
        endDate: day(1, 5, 2020),
        recurrence: { frequency: "weekly", interval: 1, until: null },
      }),
    );
    await events.add(
      meeting(work.id, {
        title: "Series ended long ago",
        startDate: day(1, 5, 2020),
        endDate: day(1, 5, 2020),
        recurrence: {
          frequency: "weekly",
          interval: 1,
          until: day(6, 1, 2026),
        },
      }),
    );
    await events.add(
      meeting(work.id, {
        title: "Series starting later",
        startDate: day(12, 1),
        endDate: day(12, 1),
        recurrence: { frequency: "daily", interval: 1, until: null },
      }),
    );
    await events.add(
      meeting(personal.id, {
        title: "Other calendar",
        startDate: day(11, 12),
        endDate: day(11, 12),
      }),
    );

    const titles = async (calendarIds: readonly number[]) =>
      (
        await events.findPossiblyBetween(day(11, 9), day(11, 15), calendarIds)
      ).map((event) => event.title);

    expect(await titles([work.id])).toEqual([
      "Old series still running",
      "Ends in the range",
      "In the range",
    ]);
    expect(await titles([work.id, personal.id])).toContain("Other calendar");
    expect(await titles([])).toEqual([]);
  });

  it("refuses an event of a calendar that does not exist", async () => {
    await expect(events.add(meeting(404))).rejects.toThrow();
  });

  it.each([
    ["a blank title", { title: "  " }],
    ["a start minute of 1440", { startMinute: 1440 }],
    ["a negative end minute", { endMinute: -1 }],
    ["a timed event without minutes", { startMinute: null, endMinute: null }],
    ["an all-day event with minutes", { allDay: true }],
    ["an end before the start on the same day", { endMinute: 599 }],
    ["an end equal to the start", { endMinute: 600 }],
    [
      "an end date before the start date",
      { endDate: toDateColumn(day(11, 15)) },
    ],
    ["a span of 32 days", { endDate: toDateColumn(day(12, 18)) }],
    ["an interval without a frequency", { recurrenceInterval: 1 }],
    [
      "an until date without a frequency",
      { recurrenceUntil: toDateColumn(day(12, 1)) },
    ],
    ["a frequency without an interval", { recurrenceFrequency: "weekly" }],
    ["a day off with times", { dayOff: true }],
    [
      "an interval of 0",
      { recurrenceFrequency: "weekly", recurrenceInterval: 0 },
    ],
    [
      "an interval of 100",
      { recurrenceFrequency: "weekly", recurrenceInterval: 100 },
    ],
    [
      "an until date before the start",
      {
        recurrenceFrequency: "weekly",
        recurrenceInterval: 1,
        recurrenceUntil: toDateColumn(day(11, 15)),
      },
    ],
  ])("refuses %s in the database itself", async (_case, overrides) => {
    const work = await calendars.add(WORK);

    await expect(
      prisma.calendarEvent.create({
        data: eventRow(work.id, overrides) as never,
      }),
    ).rejects.toThrow();
  });

  it("accepts the boundaries the database allows", async () => {
    const work = await calendars.add(WORK);

    await expect(
      prisma.calendarEvent.create({
        data: eventRow(work.id, {
          startMinute: 0,
          endMinute: 1439,
          endDate: toDateColumn(day(12, 17)),
          recurrenceFrequency: "yearly",
          recurrenceInterval: 99,
          recurrenceUntil: toDateColumn(day(11, 16)),
        }) as never,
      }),
    ).resolves.toMatchObject({ recurrenceInterval: 99 });
  });
});
