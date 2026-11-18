import { describe, expect, it } from "vitest";
import { daysAgo } from "../../../../test/achievement-history.js";
import { drawnMission } from "../../../../test/life-history.js";
import type { AchievementDefinition } from "../achievements/achievement.js";
import type { UnlockedTier } from "../achievements/standing.js";
import { ACHIEVEMENT_TIERS } from "../experience.js";
import {
  type CoinEntry,
  type StoredCoinEntry,
  balanceOf,
  coinsFrom,
  entriesToAdd,
  holdsSource,
  newestFirst,
} from "./coin-ledger.js";
import { pendingGains } from "./gains.js";
import {
  TIER_COINS,
  tierCoinEntries,
  tierSourceId,
  tierSourceOf,
} from "./tier-coins.js";

const DISTANCE: AchievementDefinition = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [
    { tier: "bronze", threshold: 25 },
    { tier: "silver", threshold: 100 },
  ],
  parameters: {},
};

const MARATHON: AchievementDefinition = {
  id: "first-marathon",
  family: "longest-run",
  category: "running",
  name: "First marathon",
  description: "A run of 42.2 km.",
  tiers: [{ tier: "diamond", threshold: 42.2 }],
  parameters: {},
};

const CATALOGUE = [DISTANCE, MARATHON];

function unlocked(
  achievementId: string,
  tier: UnlockedTier["tier"],
  days: number,
): UnlockedTier {
  return { achievementId, tier, unlockedOn: daysAgo(days), xp: 50 };
}

function entry(parts: Partial<CoinEntry> = {}): CoinEntry {
  return {
    date: daysAgo(0),
    amount: 10,
    sourceKind: "mission",
    sourceId: "2026-11-17:push-ups-30",
    label: "30 push-ups",
    fromHistory: false,
    ...parts,
  };
}

function stored(
  id: number,
  parts: Partial<StoredCoinEntry> = {},
): StoredCoinEntry {
  return { ...entry(parts), id, shown: false, ...parts };
}

describe("the coin ledger", () => {
  it("has the sum of its entries as balance, a spend being negative", () => {
    expect(balanceOf([])).toBe(0);
    expect(
      balanceOf([
        entry({ amount: 10 }),
        entry({ amount: 25 }),
        entry({ amount: -15 }),
      ]),
    ).toBe(20);
  });

  it("adds the coins of one source kind", () => {
    const entries = [
      entry({ amount: 10 }),
      entry({
        sourceKind: "achievement-tier",
        sourceId: "a:bronze",
        amount: 25,
      }),
      entry({
        sourceKind: "achievement-tier",
        sourceId: "a:silver",
        amount: 50,
      }),
    ];

    expect(coinsFrom(entries, "achievement-tier")).toBe(75);
    expect(coinsFrom(entries, "mission-bonus")).toBe(0);
  });

  it("knows a source by its kind and its id together", () => {
    const entries = [entry()];

    expect(holdsSource(entries, entry())).toBe(true);
    expect(
      holdsSource(entries, {
        sourceKind: "mission-bonus",
        sourceId: "2026-11-17:push-ups-30",
      }),
    ).toBe(false);
  });

  it("adds a gain once: not when it is stored, not twice in one run", () => {
    const again = entry({ amount: 99 });
    const other = entry({ sourceId: "2026-11-17:run" });

    expect(entriesToAdd([again, other, other], [entry()])).toEqual([other]);
  });

  it("lists the newest entry first, the later one first on the same day", () => {
    const entries = [
      stored(1, { date: daysAgo(3) }),
      stored(2, { date: daysAgo(0) }),
      stored(3, { date: daysAgo(0) }),
    ];

    expect(newestFirst(entries).map((each) => each.id)).toEqual([3, 2, 1]);
  });
});

describe("tier coins", () => {
  it("gives 10, 25, 50, 100 and 250 coins from bronze to diamond", () => {
    expect(ACHIEVEMENT_TIERS.map((tier) => TIER_COINS[tier])).toEqual([
      10, 25, 50, 100, 250,
    ]);
  });

  it("gives a tier its coins on its unlock date, titled as its badge", () => {
    expect(
      tierCoinEntries(
        [unlocked("running-distance", "silver", 12)],
        CATALOGUE,
        false,
      ),
    ).toEqual([
      {
        date: daysAgo(12),
        amount: 25,
        sourceKind: "achievement-tier",
        sourceId: "running-distance:silver",
        label: "Distance run, 100 km",
        fromHistory: false,
      },
    ]);
  });

  it("gives a single-tier achievement the coins of its tier", () => {
    const [marathon] = tierCoinEntries(
      [unlocked("first-marathon", "diamond", 40)],
      CATALOGUE,
      true,
    );

    expect(marathon).toMatchObject({
      amount: 250,
      label: "First marathon",
      fromHistory: true,
    });
  });

  it("still pays a tier whose achievement left the catalogue, under its id", () => {
    const [left] = tierCoinEntries(
      [unlocked("old-rule", "gold", 90)],
      CATALOGUE,
      true,
    );

    expect(left).toMatchObject({ amount: 50, label: "old-rule" });
  });

  it("reads an achievement and its tier back from a source id", () => {
    const source = { achievementId: "first-10k", tier: "silver" } as const;

    expect(tierSourceOf(tierSourceId(source))).toEqual(source);
    expect(tierSourceOf("2026-11-17:push-ups-30")).toBeNull();
    expect(tierSourceOf(":gold")).toBeNull();
  });

  it("backfills the stored tiers once: a second run adds nothing", () => {
    const tiers = [
      unlocked("running-distance", "bronze", 200),
      unlocked("running-distance", "silver", 12),
    ];
    const first = entriesToAdd(tierCoinEntries(tiers, CATALOGUE, true), []);
    const second = entriesToAdd(
      tierCoinEntries(tiers, CATALOGUE, false),
      first,
    );

    expect(
      first.map((each) => [each.date, each.amount, each.fromHistory]),
    ).toEqual([
      [daysAgo(200), 10, true],
      [daysAgo(12), 25, true],
    ]);
    expect(second).toEqual([]);
  });
});

describe("pendingGains", () => {
  const today = daysAgo(0);
  const mission = drawnMission(today);
  const entries: readonly StoredCoinEntry[] = [
    stored(1, {
      sourceKind: "achievement-tier",
      sourceId: "running-distance:bronze",
      amount: 10,
      label: "Distance run, 25 km",
      fromHistory: true,
    }),
    stored(2, {
      sourceKind: "achievement-tier",
      sourceId: "first-marathon:diamond",
      amount: 250,
      label: "First marathon",
      fromHistory: true,
    }),
    stored(5, {
      sourceKind: "mission-bonus",
      sourceId: "2026-W47",
      amount: 100,
      label: "All weekly missions",
    }),
    stored(3, {
      sourceKind: "achievement-tier",
      sourceId: "running-distance:silver",
      amount: 25,
      label: "Distance run, 100 km",
    }),
    stored(4, { amount: 10 }),
  ];

  it("summarises the history in one figure and lists the other gains in order", () => {
    const pending = pendingGains(entries, CATALOGUE, [mission]);

    expect(pending.balance).toBe(395);
    expect(pending.history).toEqual({ badges: 2, coins: 260 });
    expect(pending.gains).toEqual([
      {
        id: 3,
        kind: "achievement-tier",
        date: today,
        coins: 25,
        label: "Distance run, 100 km",
        badge: {
          category: "running",
          family: "running-distance",
          tier: "silver",
        },
        category: "running",
        period: null,
      },
      {
        id: 4,
        kind: "mission",
        date: today,
        coins: 10,
        label: "30 push-ups",
        badge: null,
        category: "gym",
        period: "day",
      },
      {
        id: 5,
        kind: "mission-bonus",
        date: today,
        coins: 100,
        label: "All weekly missions",
        badge: null,
        category: null,
        period: "week",
      },
    ]);
  });

  it("leaves out what was shown, the history included", () => {
    const pending = pendingGains(
      entries.map((each) => ({ ...each, shown: each.id !== 4 })),
      CATALOGUE,
      [mission],
    );

    expect(pending.history).toBeNull();
    expect(pending.gains.map((gain) => gain.id)).toEqual([4]);
    expect(pending.balance).toBe(395);
  });

  it("shows a tier without its badge when the achievement left the catalogue", () => {
    const [gain] = pendingGains(
      [
        stored(9, {
          sourceKind: "achievement-tier",
          sourceId: "old-rule:gold",
          amount: 50,
          label: "old-rule",
        }),
      ],
      CATALOGUE,
      [],
    ).gains;

    expect(gain).toMatchObject({ badge: null, category: null, coins: 50 });
  });

  it("keeps the period of a mission whose draw is no longer known", () => {
    const [gain] = pendingGains(
      [stored(4, { sourceId: "2026-W46:runs-3" })],
      CATALOGUE,
      [],
    ).gains;

    expect(gain).toMatchObject({ period: "week", category: null });
  });
});
