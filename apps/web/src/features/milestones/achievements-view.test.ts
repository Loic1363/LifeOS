import type { Achievement } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "../../../test/reward-fixtures";
import {
  type AchievementFilters,
  DEFAULT_FILTERS,
  achievementRow,
  badgesHeadline,
  categoryOptions,
  closeness,
  coinsHeadline,
  hasStatus,
  highestTier,
  isAchievementSort,
  isAchievementStatus,
  isCategoryFilter,
  latestUnlock,
  nextTier,
  tierDetail,
  tierLineText,
  visibleAchievements,
} from "./achievements-view";

const { achievements } = ACHIEVEMENTS;

function named(id: string): Achievement {
  const achievement = achievements.find((candidate) => candidate.id === id);
  if (achievement === undefined) {
    throw new Error(`No achievement "${id}" in the fixtures`);
  }
  return achievement;
}

function idsOf(filters: Partial<AchievementFilters>): readonly string[] {
  return visibleAchievements(achievements, {
    ...DEFAULT_FILTERS,
    ...filters,
  }).map((achievement) => achievement.id);
}

const DISTANCE = named("running-distance");
const MARATHON = named("first-marathon");
const NIGHTS = named("nights-7h");
const UNDER_100 = named("under-100");
const BOOKS = named("books-finished");

describe("the tiers of an achievement", () => {
  it("knows the highest tier reached and the next one", () => {
    expect(highestTier(DISTANCE)?.tier).toBe("silver");
    expect(nextTier(DISTANCE)?.tier).toBe("gold");
    expect(highestTier(MARATHON)).toBeNull();
    expect(nextTier(UNDER_100)).toBeNull();
  });

  it("knows the latest unlock date", () => {
    expect(latestUnlock(DISTANCE)).toBe("2026-10-12");
    expect(latestUnlock(BOOKS)).toBeNull();
  });

  it("measures how close the next tier is", () => {
    expect(closeness(DISTANCE)).toBeCloseTo(0.46, 6);
    expect(closeness(NIGHTS)).toBeCloseTo(28 / 30, 6);
    expect(closeness(UNDER_100)).toBeNull();
    expect(closeness(BOOKS)).toBe(0);
  });
});

describe("the filters", () => {
  it("shows everything by default", () => {
    expect(idsOf({ sort: "category" })).toEqual(
      achievements.map((achievement) => achievement.id),
    );
  });

  it("keeps one category", () => {
    expect(idsOf({ category: "running", sort: "category" })).toEqual([
      "running-distance",
      "first-marathon",
    ]);
    expect(idsOf({ category: "gym" })).toEqual([]);
  });

  it("keeps the unlocked ones: at least one tier", () => {
    expect(idsOf({ status: "unlocked", sort: "category" })).toEqual([
      "running-distance",
      "nights-7h",
      "under-100",
    ]);
  });

  it("keeps the ones in progress: a next tier and something done", () => {
    expect(idsOf({ status: "in-progress", sort: "category" })).toEqual([
      "running-distance",
      "first-marathon",
      "nights-7h",
    ]);
    expect(hasStatus(UNDER_100, "in-progress")).toBe(false);
    expect(hasStatus(BOOKS, "in-progress")).toBe(false);
  });

  it("keeps the locked ones: no tier", () => {
    expect(idsOf({ status: "locked", sort: "category" })).toEqual([
      "first-marathon",
      "books-finished",
    ]);
  });

  it("combines a category and a status", () => {
    expect(idsOf({ category: "running", status: "locked" })).toEqual([
      "first-marathon",
    ]);
  });

  it("recognises its values in an address", () => {
    expect(isCategoryFilter("all")).toBe(true);
    expect(isCategoryFilter("sleep")).toBe(true);
    expect(isCategoryFilter("cooking")).toBe(false);
    expect(isCategoryFilter(null)).toBe(false);
    expect(isAchievementStatus("in-progress")).toBe(true);
    expect(isAchievementStatus("done")).toBe(false);
    expect(isAchievementSort("closest")).toBe(true);
    expect(isAchievementSort("name")).toBe(false);
  });
});

describe("the sorts", () => {
  it("puts the latest unlock first, then the ones never unlocked in catalogue order", () => {
    expect(idsOf({ sort: "recent" })).toEqual([
      "nights-7h",
      "running-distance",
      "under-100",
      "first-marathon",
      "books-finished",
    ]);
  });

  it("groups by category in the order of the categories", () => {
    expect(idsOf({ sort: "category" })).toEqual([
      "running-distance",
      "first-marathon",
      "nights-7h",
      "under-100",
      "books-finished",
    ]);
  });

  it("puts the closest to its next tier first and the finished ones last", () => {
    expect(idsOf({ sort: "closest" })).toEqual([
      "nights-7h",
      "running-distance",
      "first-marathon",
      "books-finished",
      "under-100",
    ]);
  });
});

describe("a row of the list", () => {
  it("shows the badge of the highest tier reached, each tier with its date", () => {
    const row = achievementRow(DISTANCE);

    expect(row).toMatchObject({
      badgeTier: "silver",
      locked: false,
      badgeLabel: "Distance run, 100 km, silver",
    });
    expect(row.tiers.map(tierLineText)).toEqual([
      "Bronze · 2 May 2026",
      "Silver · 12 Oct 2026",
      "Gold",
      "Platinum",
      "Diamond",
    ]);
    expect(row.fraction).toBeCloseTo(0.46, 6);
  });

  it("shows a locked badge of the first tier when nothing is unlocked", () => {
    expect(achievementRow(BOOKS)).toMatchObject({
      badgeTier: "bronze",
      locked: true,
      badgeLabel: "Books finished, locked",
    });
  });

  it("shows the one tier of a single-tier achievement with its date", () => {
    expect(achievementRow(UNDER_100).tiers.map(tierLineText)).toEqual([
      "Gold · 20 Sep 2026",
    ]);
    expect(achievementRow(UNDER_100).fraction).toBeNull();
    expect(achievementRow(MARATHON)).toMatchObject({
      badgeTier: "diamond",
      locked: true,
    });
  });
});

describe("the detail of a tier", () => {
  it("gives its date and its coins, or says it is locked", () => {
    expect(DISTANCE.tiers.map(tierDetail)).toMatchObject([
      {
        label: "Bronze",
        date: "2 May 2026",
        coins: "+10 coins",
        locked: false,
      },
      { label: "Silver", date: "12 Oct 2026", coins: "+25 coins" },
      { label: "Gold", date: "Locked", coins: "+50 coins", locked: true },
      { label: "Platinum", date: "Locked", coins: "+100 coins" },
      { label: "Diamond", date: "Locked", coins: "+250 coins" },
    ]);
  });
});

describe("the header", () => {
  it("counts the badges unlocked out of the total and the coins they gave", () => {
    expect(badgesHeadline(ACHIEVEMENTS)).toBe("4 of 17");
    expect(coinsHeadline(ACHIEVEMENTS)).toBe("95 coins from achievements");
  });

  it("offers every category with its number of achievements", () => {
    expect(
      categoryOptions(achievements).map((option) => [
        option.value,
        option.label,
        option.count,
      ]),
    ).toEqual([
      ["all", "All", 5],
      ["running", "Running", 2],
      ["sleep", "Sleep", 1],
      ["weight", "Weight", 1],
      ["gym", "Gym", 0],
      ["learning", "Learning", 1],
      ["social", "Social", 0],
      ["drinks", "Drinks", 0],
      ["logging", "Logging", 0],
      ["plans", "Routines", 0],
    ]);
  });
});
