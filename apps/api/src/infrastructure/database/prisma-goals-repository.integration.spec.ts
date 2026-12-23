import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../../domain/goals/goals.js";
import { PrismaGoalsRepository } from "./prisma-goals-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaGoalsRepository(prisma);

const FULL_GOALS: Goals = {
  weeklyDrinkLimit: 7,
  weeklyAlcoholFreeDays: 5,
  weeklyRunningKm: 25.5,
  weeklyEnglishEpisodes: 4,
  weeklyEnglishHours: 6.5,
  weeklyPagesRead: 150,
  weeklyNewSenses: 20,
  weeklyOutings: 3,
  weeklyGymSessions: 4,
  nightlySleepMinutes: 465,
  bedtimeMinute: 1410,
  planStartDate: unsafeCalendarDate(2026, 9, 1),
  planStartWeightKg: 101.25,
  targetWeightKg: 78.5,
  targetWeightDate: unsafeCalendarDate(2027, 3, 31),
  weeklyWeightChangeKg: -0.35,
};

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaGoalsRepository", () => {
  it("answers with empty goals while nothing was ever saved", async () => {
    expect(await repository.load()).toEqual(EMPTY_GOALS);
  });

  it("round trips every goal", async () => {
    await repository.save(FULL_GOALS);

    expect(await repository.load()).toEqual(FULL_GOALS);
  });

  it("keeps a single row when the goals are saved again", async () => {
    await repository.save(FULL_GOALS);
    await repository.save({ ...FULL_GOALS, weeklyDrinkLimit: 4 });

    expect(await prisma.goals.count()).toBe(1);
    expect((await repository.load()).weeklyDrinkLimit).toBe(4);
  });

  it("clears a goal that is saved as empty", async () => {
    await repository.save(FULL_GOALS);
    await repository.save(EMPTY_GOALS);

    expect(await repository.load()).toEqual(EMPTY_GOALS);
  });

  it("refuses a second goals row", async () => {
    await repository.save(FULL_GOALS);

    await expect(prisma.goals.create({ data: { id: 2 } })).rejects.toThrow();
  });

  it("stores the plan start date as that exact date in the database", async () => {
    await repository.save(FULL_GOALS);

    const rows = await prisma.$queryRaw<{ stored: string }[]>`
      SELECT to_char("plan_start_date", 'YYYY-MM-DD') AS stored FROM "goals"
    `;

    expect(rows).toEqual([{ stored: "2026-09-01" }]);
  });

  it.each([19.99, 300.01])(
    "refuses a plan start weight of %f kg in the database itself",
    async (planStartWeightKg) => {
      await expect(
        prisma.goals.create({ data: { id: 1, planStartWeightKg } }),
      ).rejects.toThrow();
    },
  );

  it.each([-0.1, 300.1])(
    "refuses a weekly running distance of %f km in the database itself",
    async (weeklyRunningKm) => {
      await expect(
        prisma.goals.create({ data: { id: 1, weeklyRunningKm } }),
      ).rejects.toThrow();
    },
  );

  it.each([
    ["weeklyEnglishEpisodes", 0],
    ["weeklyEnglishEpisodes", 51],
    ["weeklyPagesRead", 0],
    ["weeklyPagesRead", 2001],
    ["weeklyNewSenses", 0],
    ["weeklyNewSenses", 501],
    ["weeklyOutings", 0],
    ["weeklyOutings", 15],
  ] as const)(
    "refuses %s of %i in the database itself",
    async (column, value) => {
      await expect(
        prisma.goals.create({ data: { id: 1, [column]: value } }),
      ).rejects.toThrow(/_range/);
    },
  );

  it("stores the weekly targets of learning and social at their bounds", async () => {
    await repository.save({
      ...FULL_GOALS,
      weeklyEnglishEpisodes: 50,
      weeklyPagesRead: 2000,
      weeklyNewSenses: 500,
      weeklyOutings: 14,
    });

    expect(await repository.load()).toMatchObject({
      weeklyEnglishEpisodes: 50,
      weeklyPagesRead: 2000,
      weeklyNewSenses: 500,
      weeklyOutings: 14,
    });
  });

  it.each([-1, 51])(
    "refuses a weekly drink limit of %i drinks in the database itself",
    async (weeklyDrinkLimit) => {
      await expect(
        prisma.goals.create({ data: { id: 1, weeklyDrinkLimit } }),
      ).rejects.toThrow();
    },
  );

  it.each([-1, 8])(
    "refuses %i weekly alcohol-free days in the database itself",
    async (weeklyAlcoholFreeDays) => {
      await expect(
        prisma.goals.create({ data: { id: 1, weeklyAlcoholFreeDays } }),
      ).rejects.toThrow();
    },
  );

  it("holds the weekly goals, and no longer the weekly alcohol limit in units", async () => {
    const columns = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'goals' AND column_name LIKE 'weekly_%'
      ORDER BY column_name
    `;

    expect(columns.map((column) => column.column_name)).toEqual([
      "weekly_alcohol_free_days",
      "weekly_drink_limit",
      "weekly_english_episodes",
      "weekly_english_hours",
      "weekly_gym_sessions",
      "weekly_new_senses",
      "weekly_outings",
      "weekly_pages_read",
      "weekly_running_km",
      "weekly_weight_change_kg",
    ]);
  });

  it("stores the weekly English time to the tenth of an hour, between half an hour and 100 hours", async () => {
    for (const weeklyEnglishHours of [0.5, 7.3, 100]) {
      await repository.save({ ...EMPTY_GOALS, weeklyEnglishHours });

      expect((await repository.load()).weeklyEnglishHours).toBe(
        weeklyEnglishHours,
      );
    }
    for (const weeklyEnglishHours of [0.4, 100.1]) {
      await expect(
        prisma.goals.update({ where: { id: 1 }, data: { weeklyEnglishHours } }),
      ).rejects.toThrow();
    }
  });

  it("refuses a target date that is not after the plan start date in the database itself", async () => {
    const sameDay = new Date(Date.UTC(2026, 8, 1));

    await expect(
      prisma.goals.create({
        data: { id: 1, planStartDate: sameDay, targetWeightDate: sameDay },
      }),
    ).rejects.toThrow();
  });
});
