import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../../domain/day/day-log.js";
import { PrismaDayLogRepository } from "./prisma-day-log-repository.js";
import { PrismaPeopleRepository } from "./prisma-people-repository.js";

const prisma = createTestPrismaClient();
const dayLogs = new PrismaDayLogRepository(prisma);
const people = new PrismaPeopleRepository(prisma);

const NOVEMBER_NINTH = unsafeCalendarDate(2026, 11, 9);
const NOVEMBER_TENTH = unsafeCalendarDate(2026, 11, 10);

function dayWith(date: CalendarDate, names: readonly string[]): DayLog {
  return {
    ...emptyDayLog(date),
    outings: [
      {
        description: "Lunch",
        startMinute: null,
        endMinute: null,
        people: names,
      },
    ],
  };
}

async function names(): Promise<readonly string[]> {
  return (await people.list()).map((person) => person.name);
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaPeopleRepository", () => {
  it("lists nobody in an empty database", async () => {
    expect(await people.list()).toEqual([]);
  });

  it("lists every person named on an outing once, with an identifier", async () => {
    await dayLogs.save(dayWith(NOVEMBER_NINTH, ["Romain", "Zoé"]));
    await dayLogs.save(dayWith(NOVEMBER_TENTH, ["zoe", "Sarah", "ROMAIN"]));

    const listed = await people.list();

    expect(listed.map((person) => person.name)).toEqual([
      "Romain",
      "Zoé",
      "Sarah",
    ]);
    expect(new Set(listed.map((person) => person.id)).size).toBe(3);
  });

  it("no longer lists a person once the last outing naming them is gone", async () => {
    await dayLogs.save(dayWith(NOVEMBER_NINTH, ["Romain"]));
    await dayLogs.save(dayWith(NOVEMBER_TENTH, ["Thomas"]));

    await dayLogs.save(dayWith(NOVEMBER_TENTH, []));

    expect(await names()).toEqual(["Romain"]);
  });
});
