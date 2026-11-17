import { describe, expect, it } from "vitest";
import { testActivity } from "../../../../test/garmin-records.js";
import { daysAgo, historyWith } from "../../../../test/achievement-history.js";
import { formatCalendarDate } from "../../calendar/calendar-date.js";
import type { AchievementDefinition } from "./achievement.js";
import {
  badgeTitle,
  newlyUnlocked,
  progressOf,
  standingOf,
} from "./standing.js";

const DISTANCE: AchievementDefinition = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [
    { tier: "bronze", threshold: 25 },
    { tier: "silver", threshold: 50 },
    { tier: "gold", threshold: 300 },
  ],
  parameters: {},
};

const FIRST_10K: AchievementDefinition = {
  id: "first-10k",
  family: "longest-run",
  category: "running",
  name: "First 10 km",
  description: "A run of 10 km.",
  tiers: [{ tier: "silver", threshold: 10 }],
  parameters: {},
};

const HISTORY = historyWith({
  activities: [
    testActivity(1, daysAgo(40), { distanceM: 12000 }),
    testActivity(2, daysAgo(30), { distanceM: 13000 }),
    testActivity(3, daysAgo(20), { distanceM: 13960 }),
  ],
});

describe("standingOf", () => {
  it("dates each tier at the first day its threshold was met in the history", () => {
    const standing = standingOf(DISTANCE, HISTORY);

    expect(standing.value).toBeCloseTo(38.96, 6);
    expect(
      standing.tiers.map((tier) => [
        tier.tier,
        tier.reachedOn === null ? null : formatCalendarDate(tier.reachedOn),
      ]),
    ).toEqual([
      ["bronze", "2026-10-18"],
      ["silver", null],
      ["gold", null],
    ]);
  });

  it("dates a first at the day it happened", () => {
    expect(
      standingOf(FIRST_10K, HISTORY).tiers.map((tier) => tier.reachedOn?.day),
    ).toEqual([8]);
  });
});

describe("newlyUnlocked", () => {
  it("gives the tiers reached and not stored yet, with their experience", () => {
    const standing = standingOf(
      {
        ...DISTANCE,
        tiers: [
          { tier: "bronze", threshold: 10 },
          { tier: "silver", threshold: 25 },
        ],
      },
      HISTORY,
    );

    expect(newlyUnlocked(standing, [])).toEqual([
      {
        achievementId: "running-distance",
        tier: "bronze",
        unlockedOn: daysAgo(40),
        xp: 50,
      },
      {
        achievementId: "running-distance",
        tier: "silver",
        unlockedOn: daysAgo(30),
        xp: 100,
      },
    ]);
  });

  it("never unlocks a stored tier again, whatever its stored date", () => {
    const standing = standingOf(DISTANCE, HISTORY);
    const stored = {
      achievementId: "running-distance",
      tier: "bronze" as const,
      unlockedOn: daysAgo(3),
      xp: 50,
    };

    expect(newlyUnlocked(standing, [stored])).toEqual([]);
    expect(
      newlyUnlocked(standing, [{ ...stored, achievementId: "other" }]),
    ).toHaveLength(1);
  });
});

describe("progressOf", () => {
  it("states the value against the next tier, rounded down", () => {
    expect(progressOf(standingOf(DISTANCE, HISTORY), ["bronze"])).toEqual({
      value: 38.9,
      target: 50,
      text: "38.9 of 50 km",
    });
  });

  it("states the value alone when every tier is unlocked", () => {
    expect(
      progressOf(standingOf(DISTANCE, HISTORY), ["bronze", "silver", "gold"]),
    ).toEqual({ value: 38.9, target: null, text: "38.9 km" });
  });

  it("writes thousands with a separator and a count in the singular", () => {
    expect(
      progressOf(
        standingOf(
          {
            ...DISTANCE,
            family: "running-climb",
            tiers: [{ tier: "bronze", threshold: 5000 }],
          },
          historyWith({
            activities: [testActivity(1, daysAgo(1), { elevationGainM: 1250 })],
          }),
        ),
        [],
      ).text,
    ).toBe("1,250 of 5,000 m");
    expect(
      progressOf(
        standingOf(
          {
            ...FIRST_10K,
            family: "runs",
            tiers: [{ tier: "gold", threshold: 1 }],
          },
          historyWith(),
        ),
        [],
      ).text,
    ).toBe("0 of 1 run");
  });
});

describe("badgeTitle", () => {
  it("adds the threshold of the tier to an achievement with several tiers", () => {
    expect(badgeTitle(DISTANCE, "silver")).toBe("Distance run, 50 km");
  });

  it("is the name of an achievement with one tier", () => {
    expect(badgeTitle(FIRST_10K, "silver")).toBe("First 10 km");
  });
});
