import {
  achievementsResponseSchema,
  characterResponseSchema,
  coinsResponseSchema,
  gainsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { demoStores } from "../../../test/demo-stores.js";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeMilestonesRepository } from "../../../test/fake-milestones-repository.js";
import { FakeRewardsRepository } from "../../../test/fake-rewards-repository.js";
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
  rewards = new FakeRewardsRepository(),
): Promise<TestApi> {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    milestones,
    rewards,
  });
  return api;
}

async function coins(testApi: TestApi) {
  return parseBody(
    await request(testApi.server).get("/api/milestones/coins").expect(200),
    coinsResponseSchema,
  );
}

async function gains(testApi: TestApi) {
  return parseBody(
    await request(testApi.server).get("/api/milestones/gains").expect(200),
    gainsResponseSchema,
  );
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
      badges: { unlocked: 0, total: 375 },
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
      "plans",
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
      {
        tier: "gold",
        title: "Dry Friday the 13th",
        threshold: 1,
        xp: 200,
        coins: 50,
        unlockedOn: null,
      },
    ]);
    expect(fridayThe13th(after)?.tiers).toEqual([
      {
        tier: "gold",
        title: "Dry Friday the 13th",
        threshold: 1,
        xp: 200,
        coins: 50,
        unlockedOn: "2026-11-13",
      },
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

describe("the dry birthday week", () => {
  const DRY_WEEK = [
    "2026-11-09",
    "2026-11-10",
    "2026-11-11",
    "2026-11-12",
    "2026-11-13",
    "2026-11-14",
    "2026-11-15",
  ];

  async function logDryWeek(testApi: TestApi): Promise<void> {
    for (const date of DRY_WEEK) {
      await request(testApi.server)
        .put(`/api/days/${date}`)
        .send({ mood: 4 })
        .expect(200);
    }
  }

  async function birthdayWeek(testApi: TestApi) {
    return (await achievements(testApi)).achievements.find(
      (entry) => entry.id === "dry-birthday-week",
    );
  }

  function setBirthDate(testApi: TestApi, birthDate: string | null) {
    return request(testApi.server)
      .put("/api/profile")
      .send({ displayName: "Loïc", birthDate, heightCm: null });
  }

  it("stays locked without a birth date, however dry the weeks were", async () => {
    const testApi = await startEmpty();

    await logDryWeek(testApi);
    const entry = await birthdayWeek(testApi);

    expect(entry?.description).toBe(
      "The week of your birthday, all logged without alcohol. Set your birth date in your profile.",
    );
    expect(entry?.tiers.map((tier) => tier.unlockedOn)).toEqual([null]);
  });

  it("unlocks right after the birth date is set, when the week of the birthday was logged dry", async () => {
    const testApi = await startEmpty();
    await logDryWeek(testApi);

    await setBirthDate(testApi, "1990-11-12").expect(200);

    expect((await birthdayWeek(testApi))?.tiers).toMatchObject([
      { threshold: 1, unlockedOn: "2026-11-15" },
    ]);
    expect(
      (await gains(testApi)).gains.find(
        (gain) => gain.label === "Dry birthday week",
      ),
    ).toMatchObject({ kind: "achievement-tier", date: "2026-11-15" });
  });

  it("stays locked when the birthday falls in another week", async () => {
    const testApi = await startEmpty();
    await logDryWeek(testApi);

    await setBirthDate(testApi, "1990-11-16").expect(200);

    expect(
      (await birthdayWeek(testApi))?.tiers.map((tier) => tier.unlockedOn),
    ).toEqual([null]);
  });

  it("does not run after a profile that was refused", async () => {
    const milestones = new CountingMilestones();
    const testApi = await startEmpty(milestones);
    await character(testApi);

    await setBirthDate(testApi, "2030-01-01").expect(400);
    await character(testApi);
    expect(milestones.runs).toBe(1);

    await setBirthDate(testApi, "1990-11-12").expect(200);
    await character(testApi);
    expect(milestones.runs).toBe(2);
  });
});

describe("GET /api/milestones/achievements", () => {
  it("lists every achievement of the catalogue with its tiers and its progress", async () => {
    const body = await achievements(await startWithDemoData());
    const distance = body.achievements.find(
      (entry) => entry.id === "running-distance",
    );

    expect(body.achievements).toHaveLength(107);
    expect(body.badges.total).toBe(375);
    expect(body.badges.unlocked).toBeGreaterThan(40);
    expect(distance?.tiers.map((tier) => tier.threshold)).toEqual([
      25, 100, 300, 1000, 2500,
    ]);
    expect(distance?.tiers[0]?.unlockedOn).toMatch(/^2025-/);
    expect(distance?.progress.text).toMatch(/^[\d,.]+ of [\d,.]+ km$/);
  });
});

describe("coins and missions", () => {
  it("has no coin and no mission before the missions start", async () => {
    const testApi = await startEmpty();
    const body = await character(testApi);

    expect(body.coins).toEqual({ balance: 0 });
    expect(body.missions.day.missions).toEqual([]);
    expect(body.missions.week.missions).toEqual([]);
    expect(await coins(testApi)).toEqual({ balance: 0, entries: [] });
    expect(await gains(testApi)).toEqual({
      balance: 0,
      history: null,
      gains: [],
    });
  });

  it("pays the tiers of the history at the first run and summarises them", async () => {
    const testApi = await startWithDemoData();
    const unlocked = (await achievements(testApi)).achievements.flatMap(
      (achievement) =>
        achievement.tiers.filter((tier) => tier.unlockedOn !== null),
    );
    const fromTiers = unlocked.reduce((total, tier) => total + tier.coins, 0);
    const ledger = await coins(testApi);
    const pending = await gains(testApi);
    const tierEntries = ledger.entries.filter(
      (entry) => entry.kind === "achievement-tier",
    );

    expect(tierEntries).toHaveLength(unlocked.length);
    expect((await achievements(testApi)).coins).toEqual({
      fromAchievements: fromTiers,
    });
    const fromPlans = ledger.entries
      .filter(
        (entry) =>
          entry.kind === "plan-occurrence" || entry.kind === "plan-period",
      )
      .reduce((total, entry) => total + entry.amount, 0);

    expect(fromPlans).toBeGreaterThan(0);
    expect(pending.history).toEqual({
      badges: unlocked.length,
      coins: fromTiers + fromPlans,
    });
    expect(
      pending.gains.every(
        (gain) => gain.kind === "mission" || gain.kind === "mission-bonus",
      ),
    ).toBe(true);
    expect(ledger.balance).toBe(
      fromTiers +
        fromPlans +
        pending.gains.reduce((total, gain) => total + gain.coins, 0),
    );
    expect((await character(testApi)).coins.balance).toBe(ledger.balance);
    expect(ledger.entries.map((entry) => entry.date)).toEqual(
      ledger.entries
        .map((entry) => entry.date)
        .sort()
        .reverse(),
    );
  });

  it("draws three missions for today and three for this week from the catalogue", async () => {
    const body = await character(await startWithDemoData());

    expect(body.missions.day).toMatchObject({
      period: "day",
      periodStart: "2026-11-17",
      bonus: { coins: 25 },
    });
    expect(body.missions.week).toMatchObject({
      period: "week",
      periodStart: "2026-11-16",
      bonus: { coins: 100 },
    });
    expect(body.missions.day.missions).toHaveLength(3);
    expect(body.missions.week.missions).toHaveLength(3);
    expect(
      new Set(body.missions.day.missions.map((mission) => mission.category))
        .size,
    ).toBe(3);
  });

  it("completes a mission right after the change that meets it, with the bonus", async () => {
    const testApi = await startEmpty(
      new FakeMilestonesRepository(),
      FakeRewardsRepository.startingOn(TODAY),
    );
    const before = await character(testApi);

    await request(testApi.server)
      .put("/api/days/2026-11-17")
      .send({
        weightKg: 95,
        mood: 4,
        energy: 3,
        drinks: [{ type: "water", quantity: 2 }],
      })
      .expect(200);
    const after = await character(testApi);
    const pending = await gains(testApi);

    expect(before.missions.day.missions).toHaveLength(1);
    expect(before.missions.day.missions[0]).toMatchObject({
      category: "logging",
      completed: false,
      progress: "Not yet",
    });
    expect(after.missions.day.missions[0]).toMatchObject({
      completed: true,
      progress: "Done",
    });
    expect(after.missions.day.bonus).toEqual({ coins: 25, earned: true });
    expect(pending.history).toBeNull();
    expect(pending.gains.map((gain) => [gain.kind, gain.coins])).toEqual(
      expect.arrayContaining([
        ["mission", 10],
        ["mission-bonus", 25],
      ]),
    );
    expect(pending.gains.find((gain) => gain.kind === "mission")).toMatchObject(
      { category: "logging", period: "day", badge: null },
    );
    expect(after.coins.balance).toBe(pending.balance);
    expect(pending.balance).toBeGreaterThanOrEqual(35);
  });

  it("gives a tier unlocked by a change as a gain with its badge", async () => {
    const testApi = await startEmpty();
    await gains(testApi);

    await request(testApi.server)
      .put("/api/days/2026-11-13")
      .send({ mood: 4 })
      .expect(200);
    const pending = await gains(testApi);

    expect(
      pending.gains.find((gain) => gain.label === "Dry Friday the 13th"),
    ).toMatchObject({
      kind: "achievement-tier",
      date: "2026-11-13",
      coins: 50,
      badge: { category: "drinks", family: "alcohol-free-days", tier: "gold" },
      category: "drinks",
      period: null,
    });
  });
});

describe("POST /api/milestones/gains/shown", () => {
  it("shows each gain once and the history once", async () => {
    const clock = new FixedClock(NOON);
    const stores = await demoStores(TODAY, clock);
    api = await startTestApi({ ...stores, clock });
    const first = await gains(api);
    const [gain] = first.gains;

    await request(api.server)
      .post("/api/milestones/gains/shown")
      .send({ ids: gain === undefined ? [] : [gain.id], history: false })
      .expect(204);
    const second = await gains(api);
    await request(api.server)
      .post("/api/milestones/gains/shown")
      .send({ ids: second.gains.map((each) => each.id), history: true })
      .expect(204);
    const third = await gains(api);

    expect(first.history).not.toBeNull();
    expect(first.gains.length).toBeGreaterThan(0);
    expect(second.history).toEqual(first.history);
    expect(second.gains).toEqual(first.gains.slice(1));
    expect(third).toEqual({ balance: first.balance, history: null, gains: [] });
    expect((await coins(api)).balance).toBe(first.balance);
    expect(stores.rewards.shownAt.get(gain?.id ?? 0)).toEqual(NOON);
  });

  it("ignores a number that is not a gain to show", async () => {
    const testApi = await startWithDemoData();
    const before = await gains(testApi);

    await request(testApi.server)
      .post("/api/milestones/gains/shown")
      .send({ ids: [99999], history: false })
      .expect(204);

    expect(await gains(testApi)).toEqual(before);
  });

  it("refuses a malformed request", async () => {
    const testApi = await startEmpty();

    await request(testApi.server)
      .post("/api/milestones/gains/shown")
      .send({ ids: ["7"], history: false })
      .expect(400);
    await request(testApi.server)
      .post("/api/milestones/gains/shown")
      .send({ ids: [7] })
      .expect(400);
  });
});
