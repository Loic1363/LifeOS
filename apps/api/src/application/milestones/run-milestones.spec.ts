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
import {
  type MilestoneRecords,
  totalXpIn,
} from "../../domain/milestones/milestone-records.js";
import { wholeTotal } from "../../domain/score/whole-score.js";
import { GetScore } from "../score/get-score.js";
import { GetMilestones } from "./get-milestones.js";
import { MilestonesRunner } from "./milestones-runner.js";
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
let first: MilestoneRecords;

function engine(catalogue: readonly AchievementDefinition[] = [DISTANCE]) {
  return new RunMilestones(
    scoreRepositoriesOf(stores),
    stores.milestones,
    catalogue,
    clock,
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

    expect(stored).toEqual(first);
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
    });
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
});
