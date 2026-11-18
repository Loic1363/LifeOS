import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createTestPrismaClient,
  truncateAll,
} from "../../../test/integration/test-database.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { CoinEntry } from "../../domain/milestones/coins/coin-ledger.js";
import type { DrawnMission } from "../../domain/milestones/missions/mission.js";
import { PrismaRewardsRepository } from "./prisma-rewards-repository.js";

const prisma = createTestPrismaClient();
const repository = new PrismaRewardsRepository(prisma);

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const TUESDAY = unsafeCalendarDate(2026, 11, 17);
const SHOWN_AT = new Date("2026-11-17T11:00:00.000Z");

const TIER: CoinEntry = {
  date: unsafeCalendarDate(2026, 5, 2),
  amount: 25,
  sourceKind: "achievement-tier",
  sourceId: "running-distance:silver",
  label: "Distance run, 100 km",
  fromHistory: true,
};

const MISSION: CoinEntry = {
  date: TUESDAY,
  amount: 10,
  sourceKind: "mission",
  sourceId: "2026-11-17:push-ups-30",
  label: "30 push-ups",
  fromHistory: false,
};

const BONUS: CoinEntry = {
  date: TUESDAY,
  amount: 25,
  sourceKind: "mission-bonus",
  sourceId: "2026-11-17",
  label: "All daily missions",
  fromHistory: false,
};

const PUSH_UPS: DrawnMission = {
  period: "day",
  periodStart: TUESDAY,
  position: 2,
  missionId: "push-ups-30",
  category: "gym",
  family: "repetitions",
  parameters: { exercises: ["pushUp", "elevatedPushUp"] },
  name: "30 push-ups",
  amount: 30,
  coins: 10,
};

const KILOMETRES: DrawnMission = {
  period: "week",
  periodStart: MONDAY,
  position: 1,
  missionId: "kilometres-at-goal",
  category: "running",
  family: "running-distance",
  parameters: {},
  name: "22.5 km run",
  amount: 22.5,
  coins: 40,
};

beforeEach(async () => {
  await truncateAll(prisma);
  await repository.startOver(TUESDAY);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaRewardsRepository", () => {
  it("starts with the missions start day, no entry, no mission and the history not granted", async () => {
    expect(await repository.load()).toEqual({
      coinEntries: [],
      missions: [],
      missionsStart: TUESDAY,
      historyGranted: false,
    });
  });

  it("stores the entries of the ledger and reads them back in order", async () => {
    await repository.addCoinEntries([TIER, MISSION, BONUS]);
    const { coinEntries } = await repository.load();

    expect(coinEntries).toEqual([
      { ...TIER, id: 1, shown: false },
      { ...MISSION, id: 2, shown: false },
      { ...BONUS, id: 3, shown: false },
    ]);
  });

  it("stores a source once, whatever is offered again", async () => {
    await repository.addCoinEntries([MISSION]);
    await repository.addCoinEntries([{ ...MISSION, amount: 99 }, BONUS]);
    const { coinEntries } = await repository.load();

    expect(coinEntries.map((entry) => [entry.sourceId, entry.amount])).toEqual([
      ["2026-11-17:push-ups-30", 10],
      ["2026-11-17", 25],
    ]);
  });

  it("keeps a mission and its bonus apart although they share an id", async () => {
    await repository.addCoinEntries([
      BONUS,
      { ...MISSION, sourceId: BONUS.sourceId },
    ]);

    expect((await repository.load()).coinEntries).toHaveLength(2);
  });

  it("stores the drawn missions with their parameters and keeps the first draw", async () => {
    await repository.addMissions([PUSH_UPS, KILOMETRES]);
    await repository.addMissions([{ ...PUSH_UPS, amount: 45, coins: 99 }]);

    expect((await repository.load()).missions).toEqual([KILOMETRES, PUSH_UPS]);
  });

  it("remembers when a gain was shown, once", async () => {
    await repository.addCoinEntries([TIER, MISSION]);
    await repository.markShown([2], SHOWN_AT);
    await repository.markShown([2], new Date("2026-11-18T08:00:00.000Z"));
    const { coinEntries } = await repository.load();
    const shown = await prisma.milestoneCoinShown.findMany();

    expect(coinEntries.map((entry) => entry.shown)).toEqual([false, true]);
    expect(shown).toEqual([{ entryId: 2, shownAt: SHOWN_AT }]);
  });

  it("grants the history once", async () => {
    await repository.markHistoryGranted(SHOWN_AT);
    await repository.markHistoryGranted(new Date("2026-11-18T08:00:00.000Z"));
    const state = await prisma.milestoneRewardState.findUnique({
      where: { id: 1 },
    });

    expect((await repository.load()).historyGranted).toBe(true);
    expect(state?.historyGrantedAt).toEqual(SHOWN_AT);
  });

  it("starts over on a given day, as seeding does", async () => {
    await repository.addCoinEntries([TIER, MISSION]);
    await repository.addMissions([PUSH_UPS]);
    await repository.markShown([1], SHOWN_AT);
    await repository.markHistoryGranted(SHOWN_AT);

    await repository.startOver(MONDAY);

    expect(await repository.load()).toEqual({
      coinEntries: [],
      missions: [],
      missionsStart: MONDAY,
      historyGranted: false,
    });
    expect(await prisma.milestoneCoinShown.count()).toBe(0);
  });

  it("refuses an entry of zero coins and a weekly mission that starts on a Tuesday", async () => {
    await expect(
      repository.addCoinEntries([{ ...MISSION, amount: 0 }]),
    ).rejects.toThrow();
    await expect(
      repository.addMissions([{ ...KILOMETRES, periodStart: TUESDAY }]),
    ).rejects.toThrow();
  });
});
