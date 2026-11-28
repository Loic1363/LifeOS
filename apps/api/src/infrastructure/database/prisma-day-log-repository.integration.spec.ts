import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { DayLog } from "../../domain/day/day-log.js";
import type { Outing } from "../../domain/day/outing.js";
import { NO_DRINK_TIMES } from "../../domain/day/drink-times.js";
import { PrismaDayLogRepository } from "./prisma-day-log-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaDayLogRepository(prisma);

const FIRST_OF_JANUARY = unsafeCalendarDate(2026, 1, 1);
const MIDSUMMER = unsafeCalendarDate(2026, 7, 15);
const NOVEMBER_NINTH = unsafeCalendarDate(2026, 11, 9);
const NOVEMBER_TENTH = unsafeCalendarDate(2026, 11, 10);
const NOVEMBER_ELEVENTH = unsafeCalendarDate(2026, 11, 11);

const FULL_DAY: DayLog = {
  date: NOVEMBER_TENTH,
  weightKg: 82.45,
  weightEstimated: false,
  drinks: [
    { type: "beer", sizeMl: 500, quantity: 3, abvPercent: 5 },
    { type: "coffee", sizeMl: null, quantity: 2, abvPercent: null },
    { type: "wine", sizeMl: 125, quantity: 2, abvPercent: 13.5 },
  ],
  drinkTimes: {
    beer: [
      new Date("2026-11-10T18:05:12.000Z"),
      new Date("2026-11-10T19:40:00.000Z"),
    ],
    wine: [new Date("2026-11-11T00:20:00.000Z")],
    spirits: [],
  },
  outings: [
    {
      description: "Shopping at Rive Gauche",
      startMinute: 13 * 60,
      endMinute: 16 * 60,
      people: ["Romain"],
    },
    {
      description: "Birthday at Chez Franz",
      startMinute: 21 * 60,
      endMinute: 24 * 60 + 90,
      people: ["Sarah", "Romain"],
    },
  ],
  mood: 4,
  energy: 2,
  memo: "Late night, worth it.",
};

function quietOutingDay(date: CalendarDate): DayLog {
  return {
    date,
    weightKg: null,
    weightEstimated: false,
    drinks: [],
    drinkTimes: NO_DRINK_TIMES,
    outings: [],
    mood: 3,
    energy: null,
    memo: null,
  };
}

function outing(description: string, people: readonly string[]): Outing {
  return { description, startMinute: null, endMinute: null, people };
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaDayLogRepository", () => {
  it("stores a calendar date as that exact date in the database", async () => {
    await repository.save({
      date: FIRST_OF_JANUARY,
      weightKg: 80,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });

    const rows = await prisma.$queryRaw<{ stored: string }[]>`
      SELECT to_char("date", 'YYYY-MM-DD') AS stored FROM "day_log"
    `;

    expect(rows).toEqual([{ stored: "2026-01-01" }]);
    const reloaded = await repository.find(FIRST_OF_JANUARY);
    expect(reloaded?.date).toEqual(FIRST_OF_JANUARY);
  });

  it("keeps the calendar date through a summer time change", async () => {
    await repository.save({
      date: MIDSUMMER,
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: 3,
      energy: null,
      memo: null,
    });

    const rows = await prisma.$queryRaw<{ stored: string }[]>`
      SELECT to_char("date", 'YYYY-MM-DD') AS stored FROM "day_log"
    `;

    expect(rows).toEqual([{ stored: "2026-07-15" }]);
    expect((await repository.find(MIDSUMMER))?.date).toEqual(MIDSUMMER);
  });

  it("round trips every field of a full day", async () => {
    await repository.save(FULL_DAY);

    expect(await repository.find(NOVEMBER_TENTH)).toEqual(FULL_DAY);
  });

  it("keeps the servings in the order they were saved", async () => {
    await repository.save(FULL_DAY);

    const reloaded = await repository.find(NOVEMBER_TENTH);

    expect(reloaded?.drinks.map((serving) => serving.type)).toEqual([
      "beer",
      "coffee",
      "wine",
    ]);
  });

  it("replaces a day instead of adding to it", async () => {
    await repository.save(FULL_DAY);
    await repository.save({
      ...FULL_DAY,
      weightKg: 81,
      weightEstimated: false,
      drinks: [{ type: "water", sizeMl: 250, quantity: 6, abvPercent: null }],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      memo: null,
    });

    const reloaded = await repository.find(NOVEMBER_TENTH);

    expect(reloaded?.weightKg).toBe(81);
    expect(reloaded?.drinkTimes).toEqual(NO_DRINK_TIMES);
    expect(await prisma.drinkTime.count()).toBe(0);
    expect(reloaded?.drinks).toEqual([
      { type: "water", sizeMl: 250, quantity: 6, abvPercent: null },
    ]);
    expect(reloaded?.outings).toEqual([]);
    expect(await prisma.outing.count()).toBe(0);
    expect(await prisma.outingPerson.count()).toBe(0);
    expect(await prisma.person.count()).toBe(0);
    expect(reloaded?.memo).toBeNull();
  });

  it("answers with nothing for a day that was never written", async () => {
    expect(await repository.find(NOVEMBER_TENTH)).toBeNull();
  });

  it("removes a day and its servings, and stays quiet about a missing day", async () => {
    await repository.save(FULL_DAY);

    await repository.remove(NOVEMBER_TENTH);
    await repository.remove(NOVEMBER_TENTH);

    expect(await repository.find(NOVEMBER_TENTH)).toBeNull();
    expect(await prisma.drinkServing.count()).toBe(0);
    expect(await prisma.drinkTime.count()).toBe(0);
  });

  it("keeps the drink times of each type in the order of their instants", async () => {
    await repository.save(FULL_DAY);

    const rows = await prisma.drinkTime.findMany({
      orderBy: [{ type: "asc" }, { position: "asc" }],
    });

    expect(
      rows.map((row) => [row.type, row.position, row.drunkAt.toISOString()]),
    ).toEqual([
      ["beer", 0, "2026-11-10T18:05:12.000Z"],
      ["beer", 1, "2026-11-10T19:40:00.000Z"],
      ["wine", 0, "2026-11-11T00:20:00.000Z"],
    ]);
  });

  it("replaces the drink times with the day", async () => {
    await repository.save(FULL_DAY);
    await repository.save({
      ...FULL_DAY,
      drinkTimes: {
        ...NO_DRINK_TIMES,
        beer: [new Date("2026-11-10T21:00:00.000Z")],
      },
    });

    expect((await repository.find(NOVEMBER_TENTH))?.drinkTimes).toEqual({
      ...NO_DRINK_TIMES,
      beer: [new Date("2026-11-10T21:00:00.000Z")],
    });
  });

  it("leaves the servings and their quantities alone when times are saved", async () => {
    await repository.save({ ...FULL_DAY, drinkTimes: NO_DRINK_TIMES });
    const before = await prisma.drinkServing.findMany({
      orderBy: { position: "asc" },
    });

    await repository.save(FULL_DAY);

    expect(
      await prisma.drinkServing.findMany({ orderBy: { position: "asc" } }),
    ).toEqual(before);
  });

  it.each([
    ["one second before five on its own morning", "2026-11-10T03:59:59Z"],
    ["at five the next morning", "2026-11-11T04:00:00Z"],
  ])("refuses in the database a drink time %s", async (_name, instant) => {
    await repository.save({ ...FULL_DAY, drinkTimes: NO_DRINK_TIMES });

    await expect(
      prisma.drinkTime.create({
        data: {
          dayDate: new Date("2026-11-10T00:00:00Z"),
          type: "beer",
          position: 0,
          drunkAt: new Date(instant),
        },
      }),
    ).rejects.toThrow(/drink_time_within_log_day/);
  });

  it.each([
    ["at five on its own morning", "2026-11-10T04:00:00Z"],
    ["one second before five the next morning", "2026-11-11T03:59:59Z"],
  ])("accepts in the database a drink time %s", async (_name, instant) => {
    await repository.save({ ...FULL_DAY, drinkTimes: NO_DRINK_TIMES });

    await prisma.drinkTime.create({
      data: {
        dayDate: new Date("2026-11-10T00:00:00Z"),
        type: "beer",
        position: 0,
        drunkAt: new Date(instant),
      },
    });

    expect(await prisma.drinkTime.count()).toBe(1);
  });

  it("follows the 23-hour and 25-hour log days in the database", async () => {
    const dayWithBeer = {
      ...FULL_DAY,
      outings: [],
      drinkTimes: NO_DRINK_TIMES,
    };
    await repository.save({
      ...dayWithBeer,
      date: unsafeCalendarDate(2026, 3, 28),
    });
    await repository.save({
      ...dayWithBeer,
      date: unsafeCalendarDate(2026, 10, 24),
    });
    const create = (dayDate: string, drunkAt: string) =>
      prisma.drinkTime.create({
        data: {
          dayDate: new Date(`${dayDate}T00:00:00Z`),
          type: "beer",
          position: 0,
          drunkAt: new Date(drunkAt),
        },
      });

    await expect(create("2026-03-28", "2026-03-29T03:00:00Z")).rejects.toThrow(
      /drink_time_within_log_day/,
    );
    await expect(create("2026-10-24", "2026-10-25T04:00:00Z")).rejects.toThrow(
      /drink_time_within_log_day/,
    );
    await create("2026-03-28", "2026-03-29T02:59:59Z");
    await create("2026-10-24", "2026-10-25T03:59:59Z");

    expect(await prisma.drinkTime.count()).toBe(2);
  });

  it("refuses in the database a time for a drink without alcohol and a negative position", async () => {
    await repository.save({ ...FULL_DAY, drinkTimes: NO_DRINK_TIMES });
    const row = {
      dayDate: new Date("2026-11-10T00:00:00Z"),
      drunkAt: new Date("2026-11-10T18:00:00Z"),
    };

    await expect(
      prisma.drinkTime.create({
        data: { ...row, type: "coffee", position: 0 },
      }),
    ).rejects.toThrow(/drink_time_alcoholic_type/);
    await expect(
      prisma.drinkTime.create({ data: { ...row, type: "beer", position: -1 } }),
    ).rejects.toThrow(/drink_time_position_range/);
  });

  it("lists the days that hold an alcoholic drink, with their times and outings", async () => {
    await repository.save(FULL_DAY);
    await repository.save({
      ...FULL_DAY,
      date: NOVEMBER_NINTH,
      drinks: [{ type: "soda", sizeMl: 330, quantity: 1, abvPercent: null }],
      drinkTimes: NO_DRINK_TIMES,
    });
    await repository.save({
      ...FULL_DAY,
      date: MIDSUMMER,
      drinks: [{ type: "spirits", sizeMl: 40, quantity: 1, abvPercent: 40 }],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
    });

    const days = await repository.listDaysWithAlcohol();

    expect(days.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-07-15",
      "2026-11-10",
    ]);
    expect(days[1]).toEqual(FULL_DAY);
  });

  it("reads a range in date order and leaves the days outside it alone", async () => {
    for (const date of [NOVEMBER_NINTH, NOVEMBER_TENTH, NOVEMBER_ELEVENTH]) {
      await repository.save({
        date,
        weightKg: null,
        weightEstimated: false,
        drinks: [],
        drinkTimes: NO_DRINK_TIMES,
        outings: [],
        mood: 3,
        energy: null,
        memo: null,
      });
    }

    const range = await repository.findRange(NOVEMBER_NINTH, NOVEMBER_TENTH);

    expect(range.map((day) => formatCalendarDate(day.date))).toEqual([
      "2026-11-09",
      "2026-11-10",
    ]);
  });

  it("lists the dates of the days that hold something", async () => {
    await repository.save({
      date: NOVEMBER_NINTH,
      weightKg: null,
      weightEstimated: false,
      drinks: [{ type: "coffee", sizeMl: null, quantity: 1, abvPercent: null }],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });
    await repository.save({
      date: NOVEMBER_TENTH,
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [
        {
          description: "Coffee with Clara",
          startMinute: null,
          endMinute: null,
          people: [],
        },
      ],
      mood: null,
      energy: null,
      memo: null,
    });

    expect(await repository.listLoggedDates()).toEqual([
      NOVEMBER_NINTH,
      NOVEMBER_TENTH,
    ]);
  });

  it("leaves a row without any field and without a serving out of the logged dates", async () => {
    await repository.save({
      date: NOVEMBER_NINTH,
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });

    expect(await repository.listLoggedDates()).toEqual([]);
  });

  it("finds the most recent weight strictly before a date", async () => {
    await repository.save({
      date: NOVEMBER_NINTH,
      weightKg: 83.2,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });
    await repository.save({
      date: NOVEMBER_TENTH,
      weightKg: 82.9,
      weightEstimated: false,
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });

    expect(await repository.findLatestWeightBefore(NOVEMBER_ELEVENTH)).toBe(
      82.9,
    );
    expect(await repository.findLatestWeightBefore(NOVEMBER_TENTH)).toBe(83.2);
    expect(await repository.findLatestWeightBefore(NOVEMBER_NINTH)).toBeNull();
  });

  it("leaves the estimated weights out of the latest weight before a date and of the last real weight", async () => {
    const weighed = {
      drinks: [],
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    };
    await repository.save({
      ...weighed,
      date: NOVEMBER_NINTH,
      weightKg: 83.2,
      weightEstimated: false,
    });
    await repository.save({
      ...weighed,
      date: NOVEMBER_TENTH,
      weightKg: 82.9,
      weightEstimated: true,
    });

    expect(await repository.findLatestWeightBefore(NOVEMBER_ELEVENTH)).toBe(
      83.2,
    );
    expect(await repository.findLastRealWeight()).toEqual({
      date: NOVEMBER_NINTH,
      weightKg: 83.2,
      estimated: false,
    });
    expect(await repository.findLastWeight()).toEqual({
      date: NOVEMBER_TENTH,
      weightKg: 82.9,
      estimated: true,
    });
  });

  it("has no last real weight while nothing was weighed", async () => {
    expect(await repository.findLastRealWeight()).toBeNull();
  });

  it("finds the last day with an alcoholic drink on or before a date", async () => {
    const quietDay = {
      weightKg: null,
      weightEstimated: false,
      drinkTimes: NO_DRINK_TIMES,
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    };
    await repository.save({
      ...quietDay,
      date: MIDSUMMER,
      drinks: [{ type: "wine", sizeMl: 125, quantity: 1, abvPercent: 12 }],
    });
    await repository.save({
      ...quietDay,
      date: NOVEMBER_NINTH,
      drinks: [{ type: "soda", sizeMl: 330, quantity: 1, abvPercent: null }],
    });
    await repository.save({
      ...quietDay,
      date: NOVEMBER_TENTH,
      drinks: [{ type: "water", sizeMl: 250, quantity: 4, abvPercent: null }],
    });
    await repository.save({
      ...quietDay,
      date: NOVEMBER_ELEVENTH,
      drinks: [{ type: "spirits", sizeMl: 40, quantity: 1, abvPercent: 40 }],
    });

    const lastOn = async (date: typeof NOVEMBER_TENTH) => {
      const found = await repository.findLastAlcoholicDrinkOnOrBefore(date);
      return found === null ? null : formatCalendarDate(found);
    };

    expect(await lastOn(NOVEMBER_ELEVENTH)).toBe("2026-11-11");
    expect(await lastOn(NOVEMBER_TENTH)).toBe("2026-07-15");
    expect(await lastOn(FIRST_OF_JANUARY)).toBeNull();
  });

  it("answers a save with the day as it is stored", async () => {
    expect(await repository.save(FULL_DAY)).toEqual(FULL_DAY);
  });

  it("keeps the outings of a day in order, with their people in order", async () => {
    await repository.save(FULL_DAY);

    const reloaded = await repository.find(NOVEMBER_TENTH);

    expect(reloaded?.outings).toEqual(FULL_DAY.outings);
    expect(
      await prisma.outing.findMany({
        select: { position: true, startMinute: true, endMinute: true },
        orderBy: { position: "asc" },
      }),
    ).toEqual([
      { position: 0, startMinute: 780, endMinute: 960 },
      { position: 1, startMinute: 1260, endMinute: 1530 },
    ]);
  });

  it("stores a person once and reuses it whatever the case or the accents, with the first spelling", async () => {
    await repository.save({
      ...quietOutingDay(NOVEMBER_NINTH),
      outings: [outing("Lunch", ["Zoé", "Romain"])],
    });

    const stored = await repository.save({
      ...quietOutingDay(NOVEMBER_TENTH),
      outings: [outing("Bar", ["zoe", "ROMAIN", "Sarah"])],
    });

    expect(stored.outings[0]?.people).toEqual(["Zoé", "Romain", "Sarah"]);
    expect(
      await prisma.person.findMany({
        select: { name: true, normalizedName: true },
        orderBy: { id: "asc" },
      }),
    ).toEqual([
      { name: "Zoé", normalizedName: "zoe" },
      { name: "Romain", normalizedName: "romain" },
      { name: "Sarah", normalizedName: "sarah" },
    ]);
  });

  it("forgets a person who is on no outing any more, and keeps the others", async () => {
    await repository.save({
      ...quietOutingDay(NOVEMBER_NINTH),
      outings: [outing("Lunch", ["Romain"]), outing("Bar", ["Thomas"])],
    });
    await repository.save({
      ...quietOutingDay(NOVEMBER_TENTH),
      outings: [outing("Coffee", ["Sarah"])],
    });

    await repository.save({
      ...quietOutingDay(NOVEMBER_NINTH),
      outings: [outing("Lunch", ["Romain"])],
    });
    await repository.remove(NOVEMBER_TENTH);

    expect(
      (await prisma.person.findMany({ orderBy: { id: "asc" } })).map(
        (person) => person.name,
      ),
    ).toEqual(["Romain"]);
    expect(await prisma.outing.count()).toBe(1);
    expect(await prisma.outingPerson.count()).toBe(1);
  });

  it("gives the outings of each day of a range", async () => {
    await repository.save({
      ...quietOutingDay(NOVEMBER_NINTH),
      outings: [outing("Lunch", ["Romain"])],
    });
    await repository.save({
      ...quietOutingDay(NOVEMBER_ELEVENTH),
      outings: [outing("Bar", []), outing("Club", ["Sarah"])],
    });

    const days = await repository.findRange(NOVEMBER_NINTH, NOVEMBER_ELEVENTH);

    expect(
      days.map((day) => day.outings.map((entry) => entry.description)),
    ).toEqual([["Lunch"], ["Bar", "Club"]]);
  });

  it("refuses in the database itself an end without a start, an end before its start and a blank description", async () => {
    await repository.save(quietOutingDay(NOVEMBER_NINTH));
    const dayDate = new Date("2026-11-09T00:00:00.000Z");
    const row = { dayDate, position: 0, description: "Bar" };

    await expect(
      prisma.outing.create({ data: { ...row, endMinute: 600 } }),
    ).rejects.toThrow(/outing_end_needs_start/);
    await expect(
      prisma.outing.create({
        data: { ...row, startMinute: 600, endMinute: 600 },
      }),
    ).rejects.toThrow(/outing_duration/);
    await expect(
      prisma.outing.create({
        data: { ...row, startMinute: 600, endMinute: 2041 },
      }),
    ).rejects.toThrow(/outing_duration/);
    await expect(
      prisma.outing.create({ data: { ...row, description: "  " } }),
    ).rejects.toThrow(/outing_description_not_blank/);
    await expect(
      prisma.outing.create({ data: { ...row, position: 20 } }),
    ).rejects.toThrow(/outing_position_range/);
  });

  it("refuses in the database itself a second person with the same normalised name", async () => {
    await prisma.person.create({
      data: { name: "Zoé", normalizedName: "zoe" },
    });

    await expect(
      prisma.person.create({ data: { name: "ZOE", normalizedName: "zoe" } }),
    ).rejects.toThrow();
  });
});
