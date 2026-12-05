import { describe, expect, it } from "vitest";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import { BUILT_IN_ROWS } from "../../../test/gym-records.js";
import { soberDay } from "../../../test/score-days.js";
import {
  addDays,
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import type { AchievementDefinition } from "./achievements/achievement.js";
import { achievementStatesOf, characterOf } from "./character.js";
import type { LifeHistory } from "./life-history.js";
import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
  milestoneAdditions,
} from "./milestone-records.js";
import { measured } from "./traits/trait.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);
const MONDAY = unsafeCalendarDate(2026, 11, 9);

const HISTORY: LifeHistory = {
  days: calendarDateRange(addDays(TODAY, -10), TODAY).map(soberDay),
  sleeps: calendarDateRange(addDays(TODAY, -10), TODAY).map((date) =>
    testSleep(date, { score: 80 }),
  ),
  summaries: [],
  activities: [testActivity(1, addDays(TODAY, -3), { distanceM: 12000 })],
  workouts: [],
  exercises: BUILT_IN_ROWS,
  series: [],
  videos: [],
  books: [],
  words: [],
  plans: [],
  goals: EMPTY_GOALS,
  birthday: null,
};

const DISTANCE: AchievementDefinition = {
  id: "running-distance",
  family: "running-distance",
  category: "running",
  name: "Distance run",
  description: "Kilometres run in total.",
  tiers: [
    { tier: "bronze", threshold: 5 },
    { tier: "silver", threshold: 10 },
    { tier: "gold", threshold: 100 },
  ],
  parameters: {},
};

const FIRST_10K: AchievementDefinition = {
  id: "first-10k",
  family: "longest-run",
  category: "running",
  name: "First 10 km",
  description: "A run of 10 km.",
  tiers: [{ tier: "gold", threshold: 10 }],
  parameters: {},
};

const DAYS_LOGGED: AchievementDefinition = {
  id: "days-logged",
  family: "days-logged",
  category: "logging",
  name: "Days logged",
  description: "Days with something logged.",
  tiers: [{ tier: "bronze", threshold: 3 }],
  parameters: {},
};

const CATALOGUE = [DISTANCE, FIRST_10K, DAYS_LOGGED];

const RECORDS: MilestoneRecords = {
  dailyXp: [
    { date: addDays(TODAY, -3), score: 612, xp: 61 },
    { date: addDays(TODAY, -2), score: 640, xp: 64 },
  ],
  unlockedTiers: [
    {
      achievementId: "days-logged",
      tier: "bronze",
      unlockedOn: addDays(TODAY, -8),
      xp: 50,
    },
    {
      achievementId: "running-distance",
      tier: "bronze",
      unlockedOn: addDays(TODAY, -3),
      xp: 50,
    },
    {
      achievementId: "running-distance",
      tier: "silver",
      unlockedOn: addDays(TODAY, -3),
      xp: 100,
    },
    {
      achievementId: "first-10k",
      tier: "gold",
      unlockedOn: addDays(TODAY, -3),
      xp: 200,
    },
    {
      achievementId: "left-the-file",
      tier: "diamond",
      unlockedOn: addDays(TODAY, -1),
      xp: 800,
    },
  ],
  levelUps: [2, 3, 4, 5, 6, 7, 8].map((level) => ({
    level,
    newStage: level === 4 ? 2 : level === 8 ? 3 : null,
    date: addDays(TODAY, level - 10),
    totalXp: 125 * level * (level - 1),
  })),
  traitWeeks: [
    {
      weekStart: MONDAY,
      trait: "sleep",
      state: 1,
      reading: measured(6.6667, 6, 7),
    },
    {
      weekStart: addDays(MONDAY, -7),
      trait: "sleep",
      state: 0,
      reading: measured(5, 6, 7),
    },
  ],
};

describe("characterOf", () => {
  const character = characterOf(RECORDS, HISTORY, CATALOGUE, TODAY);

  it("gives the level, the stage and the next stage from the experience that is never removed", () => {
    expect(character.progress).toEqual({
      level: 3,
      stage: 1,
      totalXp: 1325,
      xpIntoLevel: 575,
      levelCostXp: 750,
      xpToNextLevel: 175,
    });
    expect(character.stageName).toBe("on all fours");
    expect(character.nextStage).toEqual({
      stage: 2,
      level: 4,
      xpAway: 175,
      name: "knuckle-walking",
    });
  });

  it("has no next stage on the last one, and levels continue", () => {
    const veteran = characterOf(
      {
        ...NO_MILESTONE_RECORDS,
        dailyXp: Array.from({ length: 800 }, (_, index) => ({
          date: addDays(TODAY, -index - 2),
          score: 1000,
          xp: 100,
        })),
      },
      HISTORY,
      CATALOGUE,
      TODAY,
    );

    expect(veteran.progress).toMatchObject({ level: 25, stage: 7 });
    expect(veteran.nextStage).toBeNull();
  });

  it("shows the days that are not frozen yet as pending, never stored", () => {
    expect(
      character.pendingXp.map((day) => formatCalendarDate(day.date)),
    ).toEqual(["2026-11-16", "2026-11-17"]);
    expect(character.pendingXp.every((day) => day.xp > 0)).toBe(true);
    expect(character.progress.totalXp).toBe(1325);
  });

  it("states each trait from its latest stored week", () => {
    expect(character.traits[0]).toEqual({
      trait: "sleep",
      state: 1,
      sentence: {
        state: "light shadows",
        figure: "6 h 40 average",
        next: "gone from 7 h",
        notice: null,
      },
    });
  });

  it("says no data for a trait that was never evaluated", () => {
    expect(character.traits.map((trait) => trait.trait)).toEqual([
      "sleep",
      "weight",
      "activity",
      "social",
      "gym",
      "learning",
    ]);
    expect(character.traits[5]).toEqual({
      trait: "learning",
      state: 0,
      sentence: {
        state: "no glasses",
        figure: null,
        next: null,
        notice: "No data",
      },
    });
  });

  it("lists the latest five level-ups, the latest first", () => {
    expect(character.levelUps.map((levelUp) => levelUp.level)).toEqual([
      8, 7, 6, 5, 4,
    ]);
    expect(character.levelUps[0]?.newStage).toBe(3);
  });

  it("lists the latest badges, the highest tier first within a day, without those that left the file", () => {
    expect(
      character.latestBadges.map((badge) => [
        badge.title,
        badge.tier,
        formatCalendarDate(badge.date),
      ]),
    ).toEqual([
      ["First 10 km", "gold", "2026-11-14"],
      ["Distance run, 10 km", "silver", "2026-11-14"],
      ["Distance run, 5 km", "bronze", "2026-11-14"],
      ["Days logged", "bronze", "2026-11-09"],
    ]);
  });

  it("counts the badges and gives each category its highest tier", () => {
    expect(character.badges).toEqual({ unlocked: 4, total: 5 });
    expect(character.categories).toHaveLength(9);
    expect(character.categories[0]).toEqual({
      category: "running",
      family: "longest-run",
      highestTier: "gold",
      unlocked: 3,
      total: 4,
    });
    expect(character.categories[1]).toEqual({
      category: "sleep",
      family: null,
      highestTier: null,
      unlocked: 0,
      total: 0,
    });
    expect(character.categories[7]).toMatchObject({
      category: "logging",
      family: "days-logged",
      highestTier: "bronze",
    });
  });

  it("starts at level 1 without anything stored", () => {
    const fresh = characterOf(NO_MILESTONE_RECORDS, HISTORY, CATALOGUE, TODAY);

    expect(fresh.progress).toMatchObject({ level: 1, stage: 1, totalXp: 0 });
    expect(fresh.levelUps).toEqual([]);
    expect(fresh.latestBadges).toEqual([]);
    expect(fresh.pendingXp.map((day) => day.date)).toEqual([
      addDays(TODAY, -1),
      TODAY,
    ]);
  });
});

describe("achievementStatesOf", () => {
  it("gives each achievement its tiers with their stored dates and the progress to the next one", () => {
    const states = achievementStatesOf(RECORDS, HISTORY, CATALOGUE, TODAY);

    expect(states.badges).toEqual({ unlocked: 4, total: 5 });
    expect(states.achievements[0]).toEqual({
      definition: DISTANCE,
      tiers: [
        {
          tier: "bronze",
          title: "Distance run, 5 km",
          threshold: 5,
          xp: 50,
          coins: 10,
          unlockedOn: addDays(TODAY, -3),
        },
        {
          tier: "silver",
          title: "Distance run, 10 km",
          threshold: 10,
          xp: 100,
          coins: 25,
          unlockedOn: addDays(TODAY, -3),
        },
        {
          tier: "gold",
          title: "Distance run, 100 km",
          threshold: 100,
          xp: 200,
          coins: 50,
          unlockedOn: null,
        },
      ],
      progress: { value: 12, target: 100, text: "12 of 100 km" },
    });
    expect(states.achievements[1]?.progress).toEqual({
      value: 12,
      target: null,
      text: "12 km",
    });
  });

  it("uses the frozen scores for the score achievements", () => {
    const states = achievementStatesOf(
      RECORDS,
      HISTORY,
      [
        {
          ...DAYS_LOGGED,
          id: "best-evolution-score",
          family: "best-evolution-score",
          tiers: [{ tier: "gold", threshold: 700 }],
        },
      ],
      TODAY,
    );

    expect(states.achievements[0]?.progress.text).toBe("640 of 700 points");
  });

  it("agrees with the engine on what is unlocked", () => {
    const additions = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      HISTORY,
      CATALOGUE,
      TODAY,
    );
    const states = achievementStatesOf(additions, HISTORY, CATALOGUE, TODAY);

    expect(states.badges.unlocked).toBe(additions.unlockedTiers.length);
    expect(
      states.achievements.flatMap((state) =>
        state.tiers.filter((tier) => tier.unlockedOn !== null),
      ),
    ).toHaveLength(4);
  });
});
