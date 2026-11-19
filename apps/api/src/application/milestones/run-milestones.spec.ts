import { beforeAll, describe, expect, it } from "vitest";
import {
  type DemoStores,
  demoStores,
  scoreRepositoriesOf,
} from "../../../test/demo-stores.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { AchievementDefinition } from "../../domain/milestones/achievements/achievement.js";
import { levelAt, stageAt } from "../../domain/milestones/levels.js";
import { balanceOf } from "../../domain/milestones/coins/coin-ledger.js";
import { totalXpIn } from "../../domain/milestones/milestone-records.js";
import type { MissionCatalogue } from "../../domain/milestones/missions/mission.js";
import { wholeTotal } from "../../domain/score/whole-score.js";
import { GetScore } from "../score/get-score.js";
import { GetMilestones } from "./get-milestones.js";
import { MilestonesRunner, type RunAdditions } from "./milestones-runner.js";
import { RunMilestones } from "./run-milestones.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);
const NOON = new Date("2026-11-17T11:00:00Z");

const DISTANCE: AchievementDefinition = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [
    { tier: "bronze", threshold: 25 },
    { tier: "silver", threshold: 100 },
    { tier: "gold", threshold: 300 },
    { tier: "platinum", threshold: 1000 },
    { tier: "diamond", threshold: 50000 },
  ],
  parameters: {},
};

let stores: DemoStores;
let clock: FixedClock;
let first: RunAdditions;

const MISSIONS: MissionCatalogue = {
  bonus: { day: 25, week: 100 },
  missions: [
    {
      id: "weight-logged",
      period: "day",
      category: "weight",
      name: "Weight logged",
      family: "days-logged",
      parameters: { with: "weight" },
      amount: { kind: "fixed", value: 1 },
      coins: 10,
    },
    {
      id: "push-ups-9000",
      period: "week",
      category: "gym",
      name: "{n} push-ups",
      family: "repetitions",
      parameters: { exercises: ["pushUp", "elevatedPushUp"] },
      amount: { kind: "fixed", value: 9000 },
      coins: 40,
    },
  ],
};

function engine(
  catalogue: readonly AchievementDefinition[] = [DISTANCE],
  missions: MissionCatalogue = MISSIONS,
) {
  return new RunMilestones(
    scoreRepositoriesOf(stores),
    stores.milestones,
    catalogue,
    clock,
    stores.rewards,
    missions,
    stores.profile,
  );
}

beforeAll(async () => {
  clock = new FixedClock(NOON);
  stores = await demoStores(TODAY, clock);
  first = await engine().execute();
});

describe("RunMilestones on the demo data", () => {
  it("freezes every complete day from the first day of the data on its first run", () => {
    expect(formatCalendarDate(first.dailyXp[0]?.date ?? TODAY)).toBe(
      "2025-10-20",
    );
    expect(formatCalendarDate(first.dailyXp.at(-1)?.date ?? TODAY)).toBe(
      "2026-11-15",
    );
    expect(first.dailyXp).toHaveLength(392);
  });

  it("stores for a day the total that the score route shows", async () => {
    const getScore = new GetScore(scoreRepositoriesOf(stores), clock);
    for (const index of [0, 45, 200, 391]) {
      const day = first.dailyXp[index];
      const view = await getScore.execute(
        formatCalendarDate(day?.date ?? TODAY),
      );
      expect(day?.score).toBe(wholeTotal(view.score));
    }
  });

  it("stores what it added and records the levels reached", async () => {
    const stored = await stores.milestones.load();

    expect(stored).toEqual({
      dailyXp: first.dailyXp,
      unlockedTiers: first.unlockedTiers,
      levelUps: first.levelUps,
      traitWeeks: first.traitWeeks,
    });
    expect(first.levelUps.at(-1)?.level).toBe(levelAt(totalXpIn(first)));
    expect(
      first.levelUps.filter((levelUp) => levelUp.newStage !== null).length,
    ).toBe(stageAt(levelAt(totalXpIn(first))) - 1);
  });

  it("stores the weekly states of the six traits from the first complete week", () => {
    expect(formatCalendarDate(first.traitWeeks[0]?.weekStart ?? TODAY)).toBe(
      "2025-10-20",
    );
    expect(first.traitWeeks).toHaveLength(6 * 56);
  });

  it("adds nothing on a second run the same day", async () => {
    const second = await engine().execute();

    expect(second).toEqual({
      dailyXp: [],
      unlockedTiers: [],
      levelUps: [],
      traitWeeks: [],
      rewards: { missions: [], coinEntries: [] },
    });
  });

  it("gives the tiers of the history their coins once, flagged as history", async () => {
    const tierEntries = first.rewards.coinEntries.filter(
      (entry) => entry.sourceKind === "achievement-tier",
    );
    const stored = await stores.rewards.load();

    expect(tierEntries.map((entry) => entry.sourceId)).toEqual(
      first.unlockedTiers.map((tier) => `${tier.achievementId}:${tier.tier}`),
    );
    expect(tierEntries.map((entry) => entry.date)).toEqual(
      first.unlockedTiers.map((tier) => tier.unlockedOn),
    );
    expect(tierEntries.every((entry) => entry.fromHistory)).toBe(true);
    expect(tierEntries.length).toBeGreaterThan(0);
    expect(stored.historyGranted).toBe(true);
    expect(stores.rewards.historyGrantedAt).toEqual(NOON);
  });

  it("draws the missions of the start day and completes them from the data", async () => {
    const stored = await stores.rewards.load();

    expect(
      first.rewards.missions.map((mission) => [
        mission.period,
        formatCalendarDate(mission.periodStart),
        mission.name,
      ]),
    ).toEqual([
      ["day", "2026-11-17", "Weight logged"],
      ["week", "2026-11-16", "9,000 push-ups"],
    ]);
    expect(
      first.rewards.coinEntries
        .filter((entry) => entry.sourceKind !== "achievement-tier")
        .map((entry) => [entry.sourceKind, entry.sourceId, entry.amount]),
    ).toEqual([
      ["mission", "2026-11-17:weight-logged", 10],
      ["mission-bonus", "2026-11-17", 25],
    ]);
    expect(stored.missions).toEqual(first.rewards.missions);
    expect(balanceOf(stored.coinEntries)).toBe(
      balanceOf(first.rewards.coinEntries),
    );
  });

  it("keeps the stored draw when the missions file changed since", async () => {
    const edited: MissionCatalogue = {
      ...MISSIONS,
      missions: MISSIONS.missions.map((mission) => ({
        ...mission,
        amount: { kind: "fixed", value: 3 },
        coins: 99,
      })),
    };

    const additions = await engine([DISTANCE], edited).execute();

    expect(additions.rewards).toEqual({ missions: [], coinEntries: [] });
    expect(
      (await stores.rewards.load()).missions.map((mission) => mission.coins),
    ).toEqual([10, 40]);
  });

  it("draws the next day from the missions file as it is then", async () => {
    const edited: MissionCatalogue = {
      ...MISSIONS,
      missions: [
        ...MISSIONS.missions,
        {
          id: "mood-and-energy-logged",
          period: "day",
          category: "logging",
          name: "Mood and energy logged",
          family: "days-logged",
          parameters: { with: "mood" },
          amount: { kind: "fixed", value: 1 },
          coins: 15,
        },
      ],
    };
    clock.moveTo(new Date("2026-11-18T11:00:00Z"));
    const read = new GetMilestones(
      scoreRepositoriesOf(stores),
      stores.milestones,
      [DISTANCE],
      new MilestonesRunner(engine()),
      clock,
      stores.rewards,
      edited,
      stores.profile,
    );
    const shown = (await read.character()).missions.day.missions;
    clock.moveTo(NOON);

    expect(shown.map(({ mission }) => [mission.name, mission.coins])).toEqual([
      ["Mood and energy logged", 15],
    ]);
  });

  it("freezes one more day the next day and never changes the stored ones", async () => {
    clock.moveTo(new Date("2026-11-18T11:00:00Z"));
    const next = await engine().execute();
    clock.moveTo(NOON);

    expect(next.dailyXp.map((day) => day.date)).toEqual([addDays(TODAY, -1)]);
    expect((await stores.milestones.load()).dailyXp.slice(0, 392)).toEqual(
      first.dailyXp,
    );
  });

  it("applies a threshold edited in the catalogue at the next start", async () => {
    const reachable: AchievementDefinition = {
      ...DISTANCE,
      tiers: DISTANCE.tiers.map((tier) =>
        tier.tier === "diamond" ? { ...tier, threshold: 30 } : tier,
      ),
    };
    const before = (await stores.milestones.load()).unlockedTiers;

    const additions = await engine([reachable]).execute();

    expect(before.some((tier) => tier.tier === "diamond")).toBe(false);
    expect(additions.unlockedTiers).toMatchObject([
      { achievementId: "running-distance", tier: "diamond", xp: 800 },
    ]);
    expect(additions.rewards.coinEntries).toMatchObject([
      {
        sourceId: "running-distance:diamond",
        amount: 250,
        fromHistory: false,
      },
    ]);
  });
});

describe("GetMilestones", () => {
  it("answers after the run in progress and shows the days not frozen as pending", async () => {
    const runner = new MilestonesRunner(engine());
    const read = new GetMilestones(
      scoreRepositoriesOf(stores),
      stores.milestones,
      [DISTANCE],
      runner,
      clock,
      stores.rewards,
      MISSIONS,
      stores.profile,
    );

    runner.request();
    const character = await read.character();
    const achievements = await read.achievements();

    expect(character.date).toEqual(TODAY);
    expect(character.pendingXp.map((day) => day.date)).toEqual([TODAY]);
    expect(character.traits).toHaveLength(6);
    expect(achievements.achievements).toHaveLength(1);
    expect(achievements.achievements[0]?.progress.text).toMatch(/ km$/);
  });

  it("shows the balance, the missions of today and of this week, and the coins of the tiers", async () => {
    const read = new GetMilestones(
      scoreRepositoriesOf(stores),
      stores.milestones,
      [DISTANCE],
      new MilestonesRunner(engine()),
      clock,
      stores.rewards,
      MISSIONS,
      stores.profile,
    );
    const stored = await stores.rewards.load();

    const character = await read.character();
    const achievements = await read.achievements();

    expect(character.balance).toBe(balanceOf(stored.coinEntries));
    expect(character.missions.day).toMatchObject({
      period: "day",
      periodStart: TODAY,
      bonus: { coins: 25, earned: true },
    });
    expect(
      character.missions.day.missions.map(({ mission, completed, text }) => [
        mission.name,
        completed,
        text,
      ]),
    ).toEqual([["Weight logged", true, "Done"]]);
    expect(character.missions.week.missions[0]).toMatchObject({
      completed: false,
    });
    expect(character.missions.week.missions[0]?.text).toMatch(
      / of 9,000 push-ups$/,
    );
    expect(
      achievements.achievements[0]?.tiers.map((tier) => tier.coins),
    ).toEqual([10, 25, 50, 100, 250]);
    expect(achievements.coinsFromAchievements).toBe(
      stored.coinEntries
        .filter((entry) => entry.sourceKind === "achievement-tier")
        .reduce((total, entry) => total + entry.amount, 0),
    );
  });
});
