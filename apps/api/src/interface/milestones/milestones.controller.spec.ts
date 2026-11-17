import {
  achievementsResponseSchema,
  characterResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { demoStores } from "../../../test/demo-stores.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { DailyXp } from "../../domain/milestones/experience.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);
const NOON = new Date("2026-11-17T11:00:00Z");

class CountingMilestones extends FakeMilestonesRepository {
  runs = 0;

  override addDailyXp(days: readonly DailyXp[]): Promise<void> {
    this.runs += 1;
    return super.addDailyXp(days);
  }
}

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

async function startEmpty(
  milestones = new FakeMilestonesRepository(),
): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    milestones,
  });
  return api;
}

async function startWithDemoData(
  milestones = new FakeMilestonesRepository(),
): Promise<TestApi> {
  const clock = new FixedClock(NOON);
  const stores = await demoStores(TODAY, clock);
  api = await startTestApi({ ...stores, clock, milestones });
  return api;
}

async function character(testApi: TestApi) {
  return parseBody(
    await request(testApi.server)
      .get("/api/milestones/character")
      .expect(200)
      .expect("Content-Type", /json/),
    characterResponseSchema,
  );
}

async function achievements(testApi: TestApi) {
  return parseBody(
    await request(testApi.server)
      .get("/api/milestones/achievements")
      .expect(200),
    achievementsResponseSchema,
  );
}

describe("GET /api/milestones/character", () => {
  it("starts at level 1 on all fours without any data", async () => {
    const body = await character(await startEmpty());

    expect(body).toMatchObject({
      date: "2026-11-17",
      stage: { stage: 1, name: "on all fours" },
      level: 1,
      totalXp: 0,
      xpIntoLevel: 0,
      levelCostXp: 250,
      xpToNextLevel: 250,
      pendingXp: [{ date: "2026-11-17", xp: 0 }],
      nextStage: { stage: 2, name: "knuckle-walking", level: 4, xpAway: 1500 },
      levelUps: [],
      latestBadges: [],
      badges: { unlocked: 0, total: 350 },
    });
    expect(body.traits.map((trait) => trait.notice)).toEqual(
      Array.from({ length: 6 }, () => "No data"),
    );
  });

  it("answers the character of the demo data after the start-up run", async () => {
    const milestones = new FakeMilestonesRepository();
    const body = await character(await startWithDemoData(milestones));
    const stored = await milestones.load();

    expect(stored.dailyXp).toHaveLength(392);
    expect(body.totalXp).toBe(
      stored.dailyXp.reduce((total, day) => total + day.xp, 0) +
        stored.unlockedTiers.reduce((total, tier) => total + tier.xp, 0),
    );
    expect(body.level).toBeGreaterThan(8);
    expect(body.stage.stage).toBeGreaterThan(2);
    expect(body.pendingXp.map((day) => day.date)).toEqual([
      "2026-11-16",
      "2026-11-17",
    ]);
    expect(body.levelUps).toHaveLength(5);
    expect(body.levelUps[0]?.level).toBe(body.level);
    expect(body.latestBadges).toHaveLength(6);
    expect(body.badges.unlocked).toBe(stored.unlockedTiers.length);
    expect(body.traits.every((trait) => trait.notice === null)).toBe(true);
    expect(body.categories.map((category) => category.category)).toEqual([
      "running",
      "sleep",
      "weight",
      "gym",
      "learning",
      "social",
      "drinks",
      "logging",
    ]);
  });
});

describe("the milestones engine", () => {
  it("runs at start-up, after a successful change request, and never on a read", async () => {
    const milestones = new CountingMilestones();
    const testApi = await startWithDemoData(milestones);

    await character(testApi);
    expect(milestones.runs).toBe(1);

    await request(testApi.server).get("/api/score").expect(200);
    await achievements(testApi);
    await character(testApi);
    expect(milestones.runs).toBe(1);

    await request(testApi.server)
      .put("/api/days/2026-11-17")
      .send({ mood: 4 })
      .expect(200);
    await character(testApi);
    expect(milestones.runs).toBe(2);
  });

  it("does not run after a change request that was refused", async () => {
    const milestones = new CountingMilestones();
    const testApi = await startEmpty(milestones);
    await character(testApi);

    await request(testApi.server)
      .put("/api/days/2026-11-17")
      .send({ mood: 9 })
      .expect(400);
    await character(testApi);

    expect(milestones.runs).toBe(1);
  });

  it("unlocks a tier right after the change that meets it", async () => {
    const testApi = await startEmpty();
    const before = await achievements(testApi);

    await request(testApi.server)
      .put("/api/days/2026-11-13")
      .send({ mood: 4 })
      .expect(200);
    const after = await achievements(testApi);
    const fridayThe13th = (body: typeof after) =>
      body.achievements.find((entry) => entry.id === "dry-friday-13");

    expect(fridayThe13th(before)?.tiers).toEqual([
      { tier: "gold", threshold: 1, xp: 200, unlockedOn: null },
    ]);
    expect(fridayThe13th(after)?.tiers).toEqual([
      { tier: "gold", threshold: 1, xp: 200, unlockedOn: "2026-11-13" },
    ]);
    const body = await character(testApi);
    expect(body.latestBadges[0]).toMatchObject({
      achievementId: "dry-friday-13",
      title: "Dry Friday the 13th",
      tier: "gold",
      date: "2026-11-13",
    });
    expect(body.totalXp).toBeGreaterThanOrEqual(200);
  });
});

describe("GET /api/milestones/achievements", () => {
  it("lists every achievement of the catalogue with its tiers and its progress", async () => {
    const body = await achievements(await startWithDemoData());
    const distance = body.achievements.find(
      (entry) => entry.id === "running-distance",
    );

    expect(body.achievements).toHaveLength(102);
    expect(body.badges.total).toBe(350);
    expect(body.badges.unlocked).toBeGreaterThan(40);
    expect(distance?.tiers.map((tier) => tier.threshold)).toEqual([
      25, 100, 300, 1000, 2500,
    ]);
    expect(distance?.tiers[0]?.unlockedOn).toMatch(/^2025-/);
    expect(distance?.progress.text).toMatch(/^[\d,.]+ of [\d,.]+ km$/);
  });
});
