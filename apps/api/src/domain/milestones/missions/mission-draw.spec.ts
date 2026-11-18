import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyViewing,
  historyWorkout,
} from "../../../../test/achievement-history.js";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../../test/garmin-records.js";
import { PUSH_UP, repsSet } from "../../../../test/gym-records.js";
import {
  categoryMission,
  drawnMission,
  lifeHistoryWith,
  missionDefinition,
  waterDay,
} from "../../../../test/life-history.js";
import { outingDay, weighedDay } from "../../../../test/score-days.js";
import { EMPTY_GOALS, type Goals } from "../../goals/goals.js";
import {
  ACHIEVEMENT_CATEGORIES,
  type AchievementCategory,
} from "../achievements/achievement.js";
import type { DrawnMission, MissionDefinition } from "./mission.js";
import {
  type MissionDraw,
  drawMissions,
  fnv1a,
  goalAmount,
  resolvedAmount,
} from "./mission-draw.js";
import {
  ELIGIBILITY_DAYS,
  eligibilityWindow,
  eligibleCategories,
} from "./mission-eligibility.js";

const TODAY = daysAgo(0);
const YESTERDAY = daysAgo(1);

const CATALOGUE: readonly MissionDefinition[] = [
  categoryMission("push-ups", "gym", "repetitions"),
  categoryMission("squats", "gym", "repetitions"),
  categoryMission("plank", "gym", "hold-seconds"),
  categoryMission("steps", "running", "steps"),
  categoryMission("run", "running", "runs"),
  categoryMission("episode", "learning", "episodes"),
  categoryMission("pages", "learning", "pages-read"),
  categoryMission("outing", "social", "outings"),
  categoryMission("water", "drinks", "water-litres"),
  categoryMission("dry-day", "drinks", "alcohol-free-days"),
  categoryMission("weight", "weight", "days-logged"),
  categoryMission("full-day", "logging", "days-logged"),
  categoryMission("gym-week", "gym", "gym-sessions", "week"),
  categoryMission("runs-week", "running", "runs", "week"),
  categoryMission("pages-week", "learning", "pages-read", "week"),
  categoryMission("nights-week", "sleep", "nights", "week"),
];

function drawOf(parts: Partial<MissionDraw> = {}): readonly DrawnMission[] {
  return drawMissions({
    period: "day",
    periodStart: TODAY,
    definitions: CATALOGUE,
    previous: [],
    eligible: ACHIEVEMENT_CATEGORIES,
    goals: EMPTY_GOALS,
    ...parts,
  });
}

function idsOf(missions: readonly DrawnMission[]): readonly string[] {
  return missions.map((mission) => mission.missionId);
}

function categoriesOf(
  missions: readonly DrawnMission[],
): readonly AchievementCategory[] {
  return missions.map((mission) => mission.category);
}

function asPrevious(
  missions: readonly DrawnMission[],
): readonly DrawnMission[] {
  return missions.map((mission) => ({ ...mission, periodStart: YESTERDAY }));
}

describe("fnv1a", () => {
  it("is the 32-bit FNV-1a hash of a text", () => {
    expect(fnv1a("")).toBe(0x811c9dc5);
    expect(fnv1a("a")).toBe(0xe40c292c);
    expect(fnv1a("foobar")).toBe(0xbf9cf968);
  });
});

describe("drawMissions", () => {
  it("draws three missions of the period, numbered in order", () => {
    const day = drawOf();
    const week = drawOf({ period: "week", periodStart: daysAgo(1) });

    expect(day.map((mission) => mission.position)).toEqual([1, 2, 3]);
    expect(day.every((mission) => mission.period === "day")).toBe(true);
    expect(idsOf(week).every((id) => id.endsWith("-week"))).toBe(true);
    expect(week).toHaveLength(3);
  });

  it("gives the same draw every time for a period", () => {
    expect(drawOf()).toEqual(drawOf());
    expect(drawOf({ definitions: [...CATALOGUE].reverse() })).toEqual(drawOf());
  });

  it("changes from one day to the next", () => {
    const draws = Array.from({ length: 14 }, (_, day) =>
      idsOf(drawOf({ periodStart: daysAgo(-day) })).join(" "),
    );

    expect(new Set(draws).size).toBeGreaterThan(7);
  });

  it("takes one mission per category", () => {
    for (let day = 0; day < 30; day += 1) {
      const categories = categoriesOf(drawOf({ periodStart: daysAgo(-day) }));

      expect(new Set(categories).size).toBe(3);
    }
  });

  it("never draws a mission of the previous draw, nor its categories when others remain", () => {
    for (let day = 0; day < 30; day += 1) {
      const previous = asPrevious(drawOf({ periodStart: daysAgo(-day) }));
      const next = drawOf({ periodStart: daysAgo(-day - 1), previous });

      expect(idsOf(next).filter((id) => idsOf(previous).includes(id))).toEqual(
        [],
      );
      expect(
        categoriesOf(next).filter((category) =>
          categoriesOf(previous).includes(category),
        ),
      ).toEqual([]);
    }
  });

  it("returns to a category of the previous draw when too few others remain", () => {
    const eligible: readonly AchievementCategory[] = [
      "gym",
      "running",
      "learning",
      "social",
    ];
    const previous = asPrevious(drawOf({ periodStart: YESTERDAY, eligible }));
    const next = drawOf({ eligible, previous });

    expect(next).toHaveLength(3);
    expect(new Set(categoriesOf(next)).size).toBe(3);
    expect(idsOf(next).filter((id) => idsOf(previous).includes(id))).toEqual(
      [],
    );
  });

  it("takes a second mission of a category, never of the same family, when categories run out", () => {
    const next = drawOf({ eligible: ["gym"] });

    expect(idsOf(next)).toHaveLength(2);
    expect(new Set(next.map((mission) => mission.family)).size).toBe(2);
  });

  it("draws fewer than three rather than repeat a mission", () => {
    const definitions = CATALOGUE.filter((mission) =>
      ["push-ups", "steps", "episode"].includes(mission.id),
    );
    const previous = asPrevious(
      drawOf({ periodStart: YESTERDAY, definitions }),
    );

    expect(previous).toHaveLength(3);
    expect(drawOf({ definitions, previous })).toEqual([]);
  });

  it("draws only from the categories in use", () => {
    for (let day = 0; day < 30; day += 1) {
      const categories = categoriesOf(
        drawOf({
          periodStart: daysAgo(-day),
          eligible: ["learning", "social", "drinks", "logging"],
        }),
      );

      expect(
        categories.filter((category) =>
          ["gym", "running", "weight", "sleep"].includes(category),
        ),
      ).toEqual([]);
    }
  });

  it("writes the amount in the name and keeps the coins and the parameters", () => {
    const [mission] = drawOf({
      definitions: [
        missionDefinition("push-ups-30", {
          parameters: { exercises: ["pushUp", "elevatedPushUp"] },
          coins: 15,
        }),
      ],
    });

    expect(mission).toEqual(
      drawnMission(TODAY, { name: "30 push-ups", coins: 15 }),
    );
  });
});

describe("an amount from a goal", () => {
  const goals: Goals = {
    ...EMPTY_GOALS,
    weeklyGymSessions: 4,
    weeklyRunningKm: 22.5,
    weeklyAlcoholFreeDays: 0,
  };
  const atGoal = (
    goal: Parameters<typeof goalAmount>[0],
    category: AchievementCategory = "gym",
  ): MissionDefinition =>
    missionDefinition(goal.toLowerCase(), {
      period: "week",
      category,
      name: "{n} unit{s}",
      amount: { kind: "goal", goal },
    });

  it("is the goal in force, or the default the score uses", () => {
    expect(goalAmount("weeklyGymSessions", goals)).toBe(4);
    expect(goalAmount("weeklyGymSessions", EMPTY_GOALS)).toBe(3);
    expect(goalAmount("weeklyEnglishEpisodes", EMPTY_GOALS)).toBe(5);
    expect(goalAmount("weeklyPagesRead", EMPTY_GOALS)).toBe(100);
    expect(goalAmount("weeklyOutings", EMPTY_GOALS)).toBe(2);
    expect(goalAmount("weeklyAlcoholFreeDays", EMPTY_GOALS)).toBe(5);
    expect(goalAmount("weeklyRunningKm", goals)).toBe(22.5);
  });

  it("is missing without a running goal, and for a goal of zero", () => {
    expect(goalAmount("weeklyRunningKm", EMPTY_GOALS)).toBeNull();
    expect(resolvedAmount(atGoal("weeklyRunningKm"), EMPTY_GOALS)).toBeNull();
    expect(resolvedAmount(atGoal("weeklyAlcoholFreeDays"), goals)).toBeNull();
  });

  it("is drawn with the goal in the name, and left out when missing", () => {
    const definitions = [
      atGoal("weeklyGymSessions", "gym"),
      atGoal("weeklyRunningKm", "running"),
      atGoal("weeklyAlcoholFreeDays", "drinks"),
    ];
    const week = {
      period: "week",
      periodStart: daysAgo(1),
      definitions,
    } as const;

    expect(
      drawOf({ ...week, goals }).map((mission) => [
        mission.name,
        mission.amount,
      ]),
    ).toEqual(
      expect.arrayContaining([
        ["4 units", 4],
        ["22.5 units", 22.5],
      ]),
    );
    expect(drawOf({ ...week, goals })).toHaveLength(2);
    expect(
      drawOf({ ...week, goals: { ...EMPTY_GOALS, weeklyGymSessions: 1 } }).map(
        (mission) => mission.name,
      ),
    ).toEqual(expect.arrayContaining(["1 unit", "5 units"]));
  });
});

describe("eligibleCategories", () => {
  it("looks at the thirty days before the period", () => {
    expect(eligibilityWindow(TODAY)).toEqual({
      from: daysAgo(ELIGIBILITY_DAYS),
      to: YESTERDAY,
    });
  });

  it("keeps logging alone without data or goals", () => {
    expect(eligibleCategories(lifeHistoryWith(), TODAY)).toEqual(["logging"]);
  });

  it("needs Garmin data for running and sleep, goals or not", () => {
    const goals = { ...EMPTY_GOALS, weeklyRunningKm: 20 };

    expect(eligibleCategories(lifeHistoryWith({ goals }), TODAY)).toEqual([
      "logging",
    ]);
    expect(
      eligibleCategories(
        lifeHistoryWith({ summaries: [testDailySummary(daysAgo(3))] }),
        TODAY,
      ),
    ).toEqual(["running", "logging"]);
    expect(
      eligibleCategories(
        lifeHistoryWith({ activities: [testActivity(1, daysAgo(20))] }),
        TODAY,
      ),
    ).toEqual(["running", "logging"]);
    expect(
      eligibleCategories(
        lifeHistoryWith({ sleeps: [testSleep(daysAgo(1))] }),
        TODAY,
      ),
    ).toEqual(["sleep", "logging"]);
  });

  it("keeps a category with data in the window", () => {
    const history = lifeHistoryWith({
      days: [
        weighedDay(daysAgo(4), 95),
        outingDay(daysAgo(9)),
        waterDay(daysAgo(2), 4),
      ],
      workouts: [historyWorkout(1, daysAgo(30), [repsSet(PUSH_UP, 10)])],
      series: [
        { id: 1, episodes: [], viewings: [historyViewing(1, 1, daysAgo(12))] },
      ],
    });

    expect(eligibleCategories(history, TODAY)).toEqual([
      "weight",
      "gym",
      "learning",
      "social",
      "drinks",
      "logging",
    ]);
  });

  it("ignores data of the period itself and data older than the window", () => {
    const history = lifeHistoryWith({
      days: [weighedDay(TODAY, 95), outingDay(daysAgo(31))],
      workouts: [historyWorkout(1, TODAY, [repsSet(PUSH_UP, 10)])],
    });

    expect(eligibleCategories(history, TODAY)).toEqual(["logging"]);
  });

  it("keeps a category whose goal is set, without data", () => {
    const goals: Goals = {
      ...EMPTY_GOALS,
      targetWeightKg: 80,
      weeklyGymSessions: 3,
      weeklyPagesRead: 100,
      weeklyOutings: 2,
      weeklyDrinkLimit: 7,
    };

    expect(eligibleCategories(lifeHistoryWith({ goals }), TODAY)).toEqual([
      "weight",
      "gym",
      "learning",
      "social",
      "drinks",
      "logging",
    ]);
  });
});
