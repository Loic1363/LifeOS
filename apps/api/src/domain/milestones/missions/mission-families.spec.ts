import { describe, expect, it } from "vitest";
import {
  bookPlace,
  daysAgo,
  episodePlace,
  historyBook,
  historyViewing,
  historyWord,
  historyWorkout,
} from "../../../../test/achievement-history.js";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../../test/garmin-records.js";
import {
  CRUNCH,
  CURL,
  ELEVATED_PUSH_UP,
  PLANK,
  PUSH_UP,
  SQUAT,
  holdSet,
  repsSet,
  setsOf,
} from "../../../../test/gym-records.js";
import {
  fullDay,
  lifeHistoryWith,
  waterDay,
} from "../../../../test/life-history.js";
import {
  drinkingDay,
  outingDay,
  soberDay,
  weighedDay,
} from "../../../../test/score-days.js";
import { emptyDayLog } from "../../day/day-log.js";
import type { Parameters } from "../achievements/parameters.js";
import type { LifeHistory } from "../life-history.js";
import { MISSION_FAMILIES, type MissionFamily } from "./mission.js";
import { MISSION_FAMILY_RULES } from "./mission-families.js";
import type { DateWindow } from "./mission-period.js";

const TODAY: DateWindow = { from: daysAgo(0), to: daysAgo(0) };
const WEEK: DateWindow = { from: daysAgo(1), to: daysAgo(-5) };

function valueOf(
  family: MissionFamily,
  history: LifeHistory,
  window: DateWindow,
  parameters: Parameters = {},
): number {
  return MISSION_FAMILY_RULES[family].value(history, parameters, window);
}

const GYM = lifeHistoryWith({
  workouts: [
    historyWorkout(1, daysAgo(2), [repsSet(PUSH_UP, 50)]),
    historyWorkout(2, daysAgo(1), [
      ...setsOf(2, repsSet(PUSH_UP, 10)),
      repsSet(SQUAT, 20),
      holdSet(PLANK, 40),
    ]),
    historyWorkout(3, daysAgo(0), [
      repsSet(PUSH_UP, 12),
      repsSet(ELEVATED_PUSH_UP, 8),
      repsSet(CRUNCH, 25),
      repsSet(CURL, 10, 8),
      holdSet(PLANK, 60),
      holdSet(PLANK, 45),
    ]),
  ],
});

describe("the mission families", () => {
  it("has one rule per family", () => {
    expect(Object.keys(MISSION_FAMILY_RULES).sort()).toEqual(
      [...MISSION_FAMILIES].sort(),
    );
  });
});

describe("repetitions", () => {
  it("adds the repetitions of the period, holds left out", () => {
    expect(valueOf("repetitions", GYM, TODAY)).toBe(65);
    expect(valueOf("repetitions", GYM, WEEK)).toBe(105);
  });

  it("adds the repetitions of one exercise, both sides of a curl counted", () => {
    expect(valueOf("repetitions", GYM, TODAY, { exercise: "crunch" })).toBe(25);
    expect(
      valueOf("repetitions", GYM, TODAY, { exercise: "dumbbellBicepsCurl" }),
    ).toBe(20);
  });

  it("adds push-ups and elevated push-ups together when both are listed", () => {
    const both = { exercises: ["pushUp", "elevatedPushUp"] };

    expect(valueOf("repetitions", GYM, TODAY, both)).toBe(20);
    expect(valueOf("repetitions", GYM, WEEK, both)).toBe(40);
    expect(valueOf("repetitions", GYM, TODAY, { exercise: "pushUp" })).toBe(12);
  });
});

describe("hold-seconds", () => {
  it("adds the seconds held in the period", () => {
    const plank = { exercise: "plank" };

    expect(valueOf("hold-seconds", GYM, TODAY, plank)).toBe(105);
    expect(valueOf("hold-seconds", GYM, WEEK, plank)).toBe(145);
    expect(valueOf("hold-seconds", GYM, TODAY, { exercise: "pushUp" })).toBe(0);
  });
});

describe("gym-sessions", () => {
  it("counts the days of the period with at least three sets", () => {
    expect(valueOf("gym-sessions", GYM, TODAY)).toBe(1);
    expect(valueOf("gym-sessions", GYM, WEEK)).toBe(2);
    expect(
      valueOf("gym-sessions", GYM, { from: daysAgo(2), to: daysAgo(2) }),
    ).toBe(0);
  });
});

describe("steps", () => {
  const history = lifeHistoryWith({
    summaries: [
      testDailySummary(daysAgo(2), { steps: 12000 }),
      testDailySummary(daysAgo(1), { steps: 7400 }),
      testDailySummary(daysAgo(0), { steps: 5300 }),
    ],
  });

  it("adds the steps of the days of the period", () => {
    expect(valueOf("steps", history, TODAY)).toBe(5300);
    expect(valueOf("steps", history, WEEK)).toBe(12700);
  });
});

describe("runs and running-distance", () => {
  const history = lifeHistoryWith({
    activities: [
      testActivity(1, daysAgo(3), { distanceM: 10000 }),
      testActivity(2, daysAgo(1), { distanceM: 4200 }),
      testActivity(3, daysAgo(0), { distanceM: 6500 }),
      testActivity(4, daysAgo(0), { distanceM: 30000, typeKey: "cycling" }),
    ],
  });

  it("counts the runs of the period, other activities left out", () => {
    expect(valueOf("runs", history, TODAY)).toBe(1);
    expect(valueOf("runs", history, WEEK)).toBe(2);
    expect(valueOf("runs", history, WEEK, { minKm: 5 })).toBe(1);
  });

  it("adds the kilometres run in the period", () => {
    expect(valueOf("running-distance", history, TODAY)).toBe(6.5);
    expect(valueOf("running-distance", history, WEEK)).toBeCloseTo(10.7, 6);
  });
});

describe("episodes", () => {
  const history = lifeHistoryWith({
    series: [
      {
        id: 1,
        episodes: [],
        viewings: [
          historyViewing(1, 1, daysAgo(1)),
          historyViewing(2, 2, daysAgo(0)),
          historyViewing(3, 2, daysAgo(0)),
          historyViewing(4, 3, daysAgo(0), { audioLanguage: "french" }),
        ],
      },
    ],
  });

  it("counts the viewings in English of the period, rewatches included", () => {
    expect(valueOf("episodes", history, TODAY)).toBe(2);
    expect(valueOf("episodes", history, WEEK)).toBe(3);
  });
});

describe("pages-read", () => {
  const history = lifeHistoryWith({
    books: [
      historyBook(1, {
        marks: [
          { day: daysAgo(3), page: 100 },
          { day: daysAgo(1), page: 130 },
          { day: daysAgo(0), page: 148 },
        ],
      }),
      historyBook(2, { marks: [{ day: daysAgo(0), page: 12 }] }),
    ],
  });

  it("adds the pages read in the period over every book", () => {
    expect(valueOf("pages-read", history, TODAY)).toBe(30);
    expect(valueOf("pages-read", history, WEEK)).toBe(60);
  });
});

describe("new-words", () => {
  const history = lifeHistoryWith({
    words: [
      historyWord(1, [
        [episodePlace(1), daysAgo(4)],
        [bookPlace(1), daysAgo(0)],
      ]),
      historyWord(2, [[episodePlace(1), daysAgo(0)]]),
      historyWord(3, [[bookPlace(1), daysAgo(1)]]),
      historyWord(4, []),
    ],
  });

  it("counts the words first met in the period", () => {
    expect(valueOf("new-words", history, TODAY)).toBe(1);
    expect(valueOf("new-words", history, WEEK)).toBe(2);
  });
});

describe("the families read from the day log", () => {
  const history = lifeHistoryWith({
    days: [
      outingDay(daysAgo(2), 3),
      { ...waterDay(daysAgo(1), 8), outings: outingDay(daysAgo(1), 2).outings },
      { ...fullDay(daysAgo(0)), outings: outingDay(daysAgo(0)).outings },
    ],
  });

  it("counts the outings of the period", () => {
    expect(valueOf("outings", history, TODAY)).toBe(1);
    expect(valueOf("outings", history, WEEK)).toBe(3);
  });

  it("adds the litres of water of the period", () => {
    expect(valueOf("water-litres", history, TODAY)).toBe(0.25);
    expect(valueOf("water-litres", history, WEEK)).toBe(2.25);
  });

  it("counts the days with enough water, 2 litres unless told", () => {
    expect(valueOf("water-days", history, WEEK)).toBe(1);
    expect(valueOf("water-days", history, WEEK, { minLitres: 0.25 })).toBe(2);
    expect(valueOf("water-days", history, TODAY)).toBe(0);
  });
});

describe("alcohol-free-days", () => {
  const history = lifeHistoryWith({
    days: [
      soberDay(daysAgo(2)),
      drinkingDay(daysAgo(1)),
      soberDay(daysAgo(0)),
      emptyDayLog(daysAgo(-1)),
    ],
  });

  it("counts the logged days of the period without alcohol", () => {
    expect(valueOf("alcohol-free-days", history, TODAY)).toBe(1);
    expect(valueOf("alcohol-free-days", history, WEEK)).toBe(1);
    expect(
      valueOf("alcohol-free-days", history, {
        from: daysAgo(1),
        to: daysAgo(1),
      }),
    ).toBe(0);
  });
});

describe("days-logged", () => {
  const history = lifeHistoryWith({
    days: [
      weighedDay(daysAgo(1), 96),
      { ...soberDay(daysAgo(0)), energy: 3 },
      fullDay(daysAgo(-1)),
      { ...fullDay(daysAgo(-2)), drinks: [] },
      emptyDayLog(daysAgo(-3)),
    ],
  });

  it("counts the days with something logged", () => {
    expect(valueOf("days-logged", history, WEEK)).toBe(4);
  });

  it("counts the days with a weight", () => {
    expect(valueOf("days-logged", history, WEEK, { with: "weight" })).toBe(3);
  });

  it("counts the days with both mood and energy", () => {
    expect(valueOf("days-logged", history, WEEK, { with: "mood" })).toBe(3);
    expect(
      valueOf(
        "days-logged",
        lifeHistoryWith({ days: [soberDay(daysAgo(0))] }),
        TODAY,
        { with: "mood" },
      ),
    ).toBe(0);
  });

  it("counts a full day: weight, mood, energy and at least one drink entry", () => {
    expect(valueOf("days-logged", history, WEEK, { with: "full" })).toBe(1);
  });
});

describe("nights", () => {
  const history = lifeHistoryWith({
    sleeps: [
      testSleep(daysAgo(2), { totalSeconds: 30000, score: 90 }),
      testSleep(daysAgo(1), { totalSeconds: 25200, score: 82 }),
      testSleep(daysAgo(0), { totalSeconds: 21000, score: 61 }),
      testSleep(daysAgo(-1), { totalSeconds: 28800, score: 79 }),
    ],
  });

  it("counts the nights of the period that were long enough", () => {
    expect(valueOf("nights", history, WEEK, { minHours: 7 })).toBe(2);
    expect(valueOf("nights", history, TODAY, { minHours: 7 })).toBe(0);
  });

  it("counts the nights of the period with a high enough score", () => {
    expect(valueOf("nights", history, WEEK, { minScore: 80 })).toBe(1);
    expect(valueOf("nights", history, WEEK)).toBe(3);
  });
});
