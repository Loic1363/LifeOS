import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
} from "../../domain/milestones/milestone-records.js";
import {
  NO_DATA,
  NO_TARGET,
  measured,
} from "../../domain/milestones/traits/trait.js";
import { PrismaMilestonesRepository } from "./prisma-milestones-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaMilestonesRepository(prisma);

const MONDAY = unsafeCalendarDate(2026, 11, 9);
const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const SATURDAY = unsafeCalendarDate(2026, 11, 14);

const RECORDS: MilestoneRecords = {
  dailyXp: [
    { date: FRIDAY, score: 612, xp: 61 },
    { date: SATURDAY, score: 1000, xp: 100 },
  ],
  unlockedTiers: [
    {
      achievementId: "running-distance",
      tier: "bronze",
      unlockedOn: FRIDAY,
      xp: 50,
    },
    {
      achievementId: "running-distance",
      tier: "silver",
      unlockedOn: SATURDAY,
      xp: 100,
    },
  ],
  levelUps: [
    { level: 2, newStage: null, date: FRIDAY, totalXp: 261 },
    { level: 4, newStage: 2, date: SATURDAY, totalXp: 1511 },
  ],
  traitWeeks: [
    {
      weekStart: MONDAY,
      trait: "sleep",
      state: 1,
      reading: measured(6.6667, 6, 7),
    },
    { weekStart: MONDAY, trait: "activity", state: 1, reading: NO_DATA },
    { weekStart: MONDAY, trait: "weight", state: 1, reading: NO_TARGET },
  ],
};

async function store(records: MilestoneRecords): Promise<void> {
  await repository.addDailyXp(records.dailyXp);
  await repository.addUnlockedTiers(records.unlockedTiers);
  await repository.addLevelUps(records.levelUps);
  await repository.addTraitWeeks(records.traitWeeks);
}

beforeEach(async () => {
  await truncateAll(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaMilestonesRepository", () => {
  it("holds nothing in a new database", async () => {
    expect(await repository.load()).toEqual(NO_MILESTONE_RECORDS);
  });

  it("round trips the days, the tiers, the level-ups and the trait weeks", async () => {
    await store(RECORDS);

    const loaded = await repository.load();

    expect(loaded.dailyXp).toEqual(RECORDS.dailyXp);
    expect(loaded.unlockedTiers).toEqual(RECORDS.unlockedTiers);
    expect(loaded.levelUps).toEqual(RECORDS.levelUps);
    expect(loaded.traitWeeks).toEqual(
      [
        RECORDS.traitWeeks[0],
        RECORDS.traitWeeks[2],
        RECORDS.traitWeeks[1],
      ].sort(
        (left, right) =>
          ["sleep", "weight", "activity"].indexOf(left?.trait ?? "") -
          ["sleep", "weight", "activity"].indexOf(right?.trait ?? ""),
      ),
    );
  });

  it("keeps what was stored first when the same row is added again", async () => {
    await store(RECORDS);
    await store({
      dailyXp: [{ date: FRIDAY, score: 900, xp: 90 }],
      unlockedTiers: [
        {
          achievementId: "running-distance",
          tier: "bronze",
          unlockedOn: SATURDAY,
          xp: 50,
        },
      ],
      levelUps: [{ level: 2, newStage: null, date: SATURDAY, totalXp: 999 }],
      traitWeeks: [
        {
          weekStart: MONDAY,
          trait: "sleep",
          state: 2,
          reading: measured(8, 6, 7),
        },
      ],
    });

    const loaded = await repository.load();

    expect(loaded.dailyXp).toEqual(RECORDS.dailyXp);
    expect(loaded.unlockedTiers).toEqual(RECORDS.unlockedTiers);
    expect(loaded.levelUps).toEqual(RECORDS.levelUps);
    expect(loaded.traitWeeks.find((week) => week.trait === "sleep")).toEqual(
      RECORDS.traitWeeks[0],
    );
  });

  it("accepts empty additions", async () => {
    await store(NO_MILESTONE_RECORDS);

    expect(await repository.load()).toEqual(NO_MILESTONE_RECORDS);
  });

  it("empties the four tables", async () => {
    await store(RECORDS);

    await repository.removeAll();

    expect(await repository.load()).toEqual(NO_MILESTONE_RECORDS);
  });
});

describe("the milestones tables", () => {
  it("refuse a daily amount above 100 and a score above 1000", async () => {
    await expect(
      repository.addDailyXp([{ date: FRIDAY, score: 612, xp: 101 }]),
    ).rejects.toThrow();
    await expect(
      repository.addDailyXp([{ date: FRIDAY, score: 1001, xp: 100 }]),
    ).rejects.toThrow();
  });

  it("refuse a trait week that does not start on a Monday or whose figures do not match its reading", async () => {
    await expect(
      repository.addTraitWeeks([
        { weekStart: FRIDAY, trait: "sleep", state: 1, reading: NO_DATA },
      ]),
    ).rejects.toThrow();
    await expect(
      repository.addTraitWeeks([
        {
          weekStart: MONDAY,
          trait: "sleep",
          state: 1,
          reading: { kind: "no_data", value: 6.5, lower: 6, upper: 7 },
        },
      ]),
    ).rejects.toThrow();
    await expect(
      repository.addTraitWeeks([
        { weekStart: MONDAY, trait: "sleep", state: 3, reading: NO_DATA },
      ]),
    ).rejects.toThrow();
  });

  it("refuse a first level and a stage outside two to seven", async () => {
    await expect(
      repository.addLevelUps([
        { level: 1, newStage: null, date: FRIDAY, totalXp: 0 },
      ]),
    ).rejects.toThrow();
    await expect(
      repository.addLevelUps([
        { level: 30, newStage: 8, date: FRIDAY, totalXp: 110000 },
      ]),
    ).rejects.toThrow();
  });
});
