import { describe, expect, it } from "vitest";
import { settledHomeOccurrence } from "../../../test/plan-samples.js";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import { drinkingDay, outingDay, soberDay } from "../../../test/score-days.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../goals/goals.js";
import {
  NO_LEARNING,
  type ScoreCriterion,
  type ScoreSources,
  evolutionScore,
  scoreSourceSpans,
} from "./evolution-score.js";
import { scoreWeekDates } from "./score-history.js";
import { SCORE_CRITERION_MAXIMUM, SCORE_MAXIMUM } from "./score-rules.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const TUESDAY = addDays(FRIDAY, -3);

const GOALS: Goals = {
  ...EMPTY_GOALS,
  weeklyDrinkLimit: 7,
  weeklyAlcoholFreeDays: 5,
  weeklyRunningKm: 21,
  planStartDate: addDays(FRIDAY, -100),
  planStartWeightKg: 101,
  targetWeightDate: addDays(FRIDAY, 100),
  targetWeightKg: 80,
};

const NOTHING: ScoreSources = {
  days: [],
  weights: [],
  sleeps: [],
  activities: [],
  gymDays: [],
  homeOccurrences: [],
  learning: NO_LEARNING,
  goals: EMPTY_GOALS,
};

function everyDayOfTheWindow<Item>(
  build: (offset: number) => Item,
): readonly Item[] {
  return Array.from({ length: 30 }, (_, index) => build(-index));
}

const BEST_HABITS: ScoreSources = {
  days: everyDayOfTheWindow((offset) =>
    offset % 2 === 0
      ? outingDay(addDays(FRIDAY, offset))
      : soberDay(addDays(FRIDAY, offset)),
  ),
  weights: everyDayOfTheWindow((offset) => ({
    date: addDays(FRIDAY, offset),
    weightKg: 90 - 0.1 * offset,
  })),
  sleeps: everyDayOfTheWindow((offset) =>
    testSleep(addDays(FRIDAY, offset), { score: 100 }),
  ),
  activities: [testActivity(1, FRIDAY, { distanceM: 120000 })],
  homeOccurrences: [settledHomeOccurrence("done", FRIDAY)],
  gymDays: everyDayOfTheWindow((offset) => ({
    date: addDays(FRIDAY, offset),
    sets: 9,
  })),
  learning: {
    videos: [],
    viewings: everyDayOfTheWindow((offset) => ({
      day: addDays(FRIDAY, offset),
      audioLanguage: "english" as const,
    })),
    books: [
      everyDayOfTheWindow((offset) => ({
        day: addDays(FRIDAY, offset),
        page: (30 + offset) * 20,
      })),
    ],
    senseDays: everyDayOfTheWindow((offset) => addDays(FRIDAY, offset)).flatMap(
      (day) => [day, day, day, day, day],
    ),
  },
  goals: GOALS,
};

function fail(): never {
  throw new Error("The criterion is missing");
}

function weeklyTargetOf(criterion: ScoreCriterion): number | null {
  return "weeklyTarget" in criterion.inputs
    ? criterion.inputs.weeklyTarget
    : null;
}

function countOf(criterion: ScoreCriterion): number | null {
  return "count" in criterion.inputs ? criterion.inputs.count : null;
}

describe("evolutionScore", () => {
  it("is zero out of 1000 when nothing is known", () => {
    const score = evolutionScore(NOTHING, FRIDAY);

    expect(score.total).toBe(0);
    expect(score.maximum).toBe(1000);
    expect(score.date).toEqual(FRIDAY);
    expect(formatCalendarDate(score.window.from)).toBe("2026-10-15");
  });

  it("has the three pillars in order, each tracked with its criteria", () => {
    const score = evolutionScore(NOTHING, FRIDAY);

    expect(
      score.pillars.map(({ key, maximum, state }) => [key, maximum, state]),
    ).toEqual([
      ["health", 400, "tracked"],
      ["learning", 300, "tracked"],
      ["social", 300, "tracked"],
    ]);
    expect(
      score.pillars.map((pillar) =>
        pillar.criteria.map((criterion) => criterion.key),
      ),
    ).toEqual([
      ["sleep", "alcohol", "running", "weight", "gym", "homeUpkeep"],
      ["englishEpisodes", "reading", "vocabulary"],
      ["outings"],
    ]);
  });

  it("reaches 1000 with the best habits", () => {
    const score = evolutionScore(BEST_HABITS, FRIDAY);

    expect(score.pillars[0]?.points).toBe(400);
    expect(score.pillars[1]?.points).toBeCloseTo(300, 10);
    expect(score.pillars[2]?.points).toBeCloseTo(300, 10);
    expect(score.total).toBeCloseTo(SCORE_MAXIMUM, 10);
  });

  it("scores learning from English episodes, pages read and new senses", () => {
    const score = evolutionScore(
      {
        ...NOTHING,
        learning: {
          videos: [],
          viewings: [
            { day: TUESDAY, audioLanguage: "english" },
            { day: TUESDAY, audioLanguage: "english" },
            { day: TUESDAY, audioLanguage: "french" },
          ],
          books: [[{ day: TUESDAY, page: 50 }]],
          senseDays: [TUESDAY, FRIDAY, FRIDAY],
        },
      },
      FRIDAY,
    );
    const learning = score.pillars[1];

    expect(learning?.criteria.map(countOf)).toEqual([2, 50, 3]);
    expect(learning?.points).toBeCloseTo(
      (120 * 2) / (150 / 7) + (120 * 50) / (3000 / 7) + (60 * 3) / (900 / 7),
      10,
    );
    expect(score.total).toBeCloseTo(learning?.points ?? 0, 10);
  });

  it("counts the videos in the Learning pillar only, by their duration", () => {
    const withoutVideos = evolutionScore(
      { ...BEST_HABITS, learning: NO_LEARNING },
      FRIDAY,
    );
    const withVideos = evolutionScore(
      {
        ...BEST_HABITS,
        learning: {
          ...NO_LEARNING,
          videos: [
            { day: FRIDAY, durationSeconds: 20 * 60 },
            { day: addDays(FRIDAY, -8), durationSeconds: 80 * 60 },
          ],
        },
      },
      FRIDAY,
    );
    const pillarOf = (score: typeof withVideos, key: string) =>
      score.pillars.find((pillar) => pillar.key === key) ?? fail();
    const english =
      pillarOf(withVideos, "learning").criteria.find(
        (criterion) => criterion.key === "englishEpisodes",
      ) ?? fail();

    expect(countOf(english)).toBe(2.5);
    expect(english.points).toBeCloseTo((120 * 2.5) / (150 / 7), 10);
    expect(pillarOf(withoutVideos, "learning").points).toBe(0);
    expect(pillarOf(withVideos, "learning").points).toBe(english.points);
    expect(pillarOf(withVideos, "health")).toEqual(
      pillarOf(withoutVideos, "health"),
    );
    expect(pillarOf(withVideos, "social")).toEqual(
      pillarOf(withoutVideos, "social"),
    );
    expect(withVideos.total - withoutVideos.total).toBeCloseTo(
      english.points,
      10,
    );
  });

  it("scores social from the outings, capped per week", () => {
    const score = evolutionScore(
      { ...NOTHING, days: [outingDay(TUESDAY, 5), outingDay(FRIDAY)] },
      FRIDAY,
    );
    const social = score.pillars[2];

    expect(social?.criteria.map(countOf)).toEqual([6]);
    expect(social?.points).toBeCloseTo((300 * (10 / 7)) / (60 / 7), 10);
  });

  it("keeps every criterion between zero and its maximum", () => {
    for (const sources of [NOTHING, BEST_HABITS]) {
      for (const pillar of evolutionScore(sources, FRIDAY).pillars) {
        for (const criterion of pillar.criteria) {
          expect(criterion.maximum).toBe(
            SCORE_CRITERION_MAXIMUM[criterion.key],
          );
          expect(criterion.points).toBeGreaterThanOrEqual(0);
          expect(criterion.points).toBeLessThanOrEqual(criterion.maximum);
        }
      }
    }
  });

  it("adds the criteria into the pillars and the pillars into the total", () => {
    const score = evolutionScore(
      {
        days: [
          soberDay(FRIDAY),
          drinkingDay(addDays(FRIDAY, -1), 9),
          outingDay(addDays(FRIDAY, -2)),
        ],
        weights: [{ date: FRIDAY, weightKg: 85 }],
        sleeps: [testSleep(FRIDAY, { score: 77 })],
        activities: [testActivity(1, FRIDAY, { distanceM: 12345 })],
        gymDays: [{ date: FRIDAY, sets: 4 }],
        homeOccurrences: [],
        learning: {
          videos: [],
          viewings: [{ day: FRIDAY, audioLanguage: "english" }],
          books: [[{ day: FRIDAY, page: 12 }]],
          senseDays: [FRIDAY],
        },
        goals: GOALS,
      },
      FRIDAY,
    );

    for (const pillar of score.pillars) {
      expect(pillar.points).toBeCloseTo(
        pillar.criteria.reduce((sum, criterion) => sum + criterion.points, 0),
        10,
      );
      expect(pillar.points).toBeGreaterThan(0);
    }
    expect(score.total).toBeCloseTo(
      score.pillars.reduce((sum, pillar) => sum + pillar.points, 0),
      10,
    );
  });

  it("gives the same score whatever was logged after the date", () => {
    const tomorrow = addDays(FRIDAY, 1);
    const later: ScoreSources = {
      days: [...BEST_HABITS.days, drinkingDay(tomorrow, 30)],
      weights: [...BEST_HABITS.weights, { date: tomorrow, weightKg: 120 }],
      sleeps: [...BEST_HABITS.sleeps, testSleep(tomorrow, { score: 10 })],
      activities: [
        ...BEST_HABITS.activities,
        testActivity(2, tomorrow, { distanceM: 5000 }),
      ],
      gymDays: [...BEST_HABITS.gymDays, { date: tomorrow, sets: 30 }],
      homeOccurrences: [
        ...BEST_HABITS.homeOccurrences,
        settledHomeOccurrence("missed", tomorrow),
      ],
      learning: {
        videos: [],
        viewings: [
          ...BEST_HABITS.learning.viewings,
          { day: tomorrow, audioLanguage: "english" },
        ],
        books: [...BEST_HABITS.learning.books, [{ day: tomorrow, page: 400 }]],
        senseDays: [...BEST_HABITS.learning.senseDays, tomorrow],
      },
      goals: GOALS,
    };

    expect(evolutionScore(later, FRIDAY)).toEqual(
      evolutionScore(BEST_HABITS, FRIDAY),
    );
  });

  it("uses the goals it is given", () => {
    const withoutGoals = evolutionScore(
      { ...BEST_HABITS, goals: EMPTY_GOALS },
      FRIDAY,
    );
    const health = withoutGoals.pillars[0];

    expect(health?.criteria.map((criterion) => criterion.points)).toEqual([
      70, 70, 65, 0, 65, 65,
    ]);
  });

  it("uses the default weekly target of 3 gym sessions without goals", () => {
    const gym = evolutionScore(NOTHING, FRIDAY).pillars[0]?.criteria.find(
      (criterion) => criterion.key === "gym",
    );

    expect(gym?.key).toBe("gym");
    expect(gym === undefined ? null : weeklyTargetOf(gym)).toBe(3);
  });

  it("uses the default weekly targets of 5, 100, 30 and 2 without goals", () => {
    const score = evolutionScore(NOTHING, FRIDAY);

    expect(
      score.pillars
        .slice(1)
        .flatMap((pillar) => pillar.criteria.map(weeklyTargetOf)),
    ).toEqual([5, 100, 30, 2]);
  });

  it("follows the weekly targets edited in the goals", () => {
    const sources: ScoreSources = {
      ...NOTHING,
      days: [outingDay(TUESDAY)],
      learning: {
        videos: [],
        viewings: [{ day: TUESDAY, audioLanguage: "english" }],
        books: [[{ day: TUESDAY, page: 10 }]],
        senseDays: [TUESDAY],
      },
    };
    const points = (goals: Goals) =>
      evolutionScore({ ...sources, goals }, FRIDAY)
        .pillars.slice(1)
        .flatMap((pillar) =>
          pillar.criteria.map((criterion) => criterion.points),
        );
    const defaults = points(EMPTY_GOALS);
    const doubled = points({
      ...EMPTY_GOALS,
      weeklyEnglishEpisodes: 10,
      weeklyPagesRead: 200,
      weeklyNewSenses: 60,
      weeklyOutings: 4,
    });

    expect(defaults).toHaveLength(4);
    expect(defaults[3]).toBeCloseTo(35, 10);
    doubled.forEach((value, index) => {
      expect(value).toBeCloseTo((defaults[index] ?? 0) / 2, 10);
    });
    expect(doubled[3]).toBeCloseTo(17.5, 10);
  });
});

describe("gym in the health pillar", () => {
  const WEEK_45 = [2, 4, 6].map((dayOfMonth) =>
    unsafeCalendarDate(2026, 11, dayOfMonth),
  );
  const WINDOW_TARGET = (3 * 30) / 7;

  function gymOf(sources: ScoreSources): ScoreCriterion | undefined {
    return evolutionScore(sources, FRIDAY).pillars[0]?.criteria.find(
      (criterion) => criterion.key === "gym",
    );
  }

  it("is worth 65 points, in a health pillar of six criteria that add up to 400", () => {
    const health = evolutionScore(BEST_HABITS, FRIDAY).pillars[0];

    expect(health?.criteria.map((criterion) => criterion.maximum)).toEqual([
      70, 70, 65, 65, 65, 65,
    ]);
    expect(health?.criteria.map((criterion) => criterion.points)).toEqual([
      70, 70, 65, 65, 65, 65,
    ]);
    expect(health?.points).toBe(400);
  });

  it("scores nothing for days with fewer than three sets", () => {
    const gym = gymOf({
      ...NOTHING,
      gymDays: WEEK_45.map((date) => ({ date, sets: 2 })),
    });

    expect(gym?.points).toBe(0);
    expect(countOf(gym ?? fail())).toBe(0);
  });

  it("counts a day with three sets as one session, against three a week", () => {
    const gym = gymOf({
      ...NOTHING,
      gymDays: WEEK_45.map((date) => ({ date, sets: 3 })),
    });

    expect(countOf(gym ?? fail())).toBe(3);
    expect(gym?.points).toBeCloseTo((65 * 3) / WINDOW_TARGET, 10);
  });

  it("caps a week at its target, so seven sessions in one week count as three", () => {
    const everyDayOfWeek45 = Array.from({ length: 7 }, (_, index) => ({
      date: addDays(unsafeCalendarDate(2026, 11, 2), index),
      sets: 9,
    }));
    const gym = gymOf({ ...NOTHING, gymDays: everyDayOfWeek45 });

    expect(countOf(gym ?? fail())).toBe(7);
    expect(gym?.points).toBeCloseTo((65 * 3) / WINDOW_TARGET, 10);
  });

  it("follows the weekly target edited in the goals", () => {
    const gymDays = WEEK_45.map((date) => ({ date, sets: 5 }));
    const once = gymOf({
      ...NOTHING,
      gymDays,
      goals: { ...EMPTY_GOALS, weeklyGymSessions: 1 },
    });
    const sixTimes = gymOf({
      ...NOTHING,
      gymDays,
      goals: { ...EMPTY_GOALS, weeklyGymSessions: 6 },
    });

    expect(weeklyTargetOf(once ?? fail())).toBe(1);
    expect(once?.points).toBeCloseTo((65 * 1) / (30 / 7), 10);
    expect(sixTimes?.points).toBeCloseTo((65 * 3) / (180 / 7), 10);
  });

  it("leaves the four earlier criteria at the share of their new maximum they had out of 100", () => {
    const score = evolutionScore(
      {
        ...NOTHING,
        sleeps: [testSleep(FRIDAY, { score: 50 })],
        activities: [testActivity(1, FRIDAY, { distanceM: 20000 })],
        days: [soberDay(FRIDAY)],
      },
      FRIDAY,
    );
    const points = Object.fromEntries(
      (score.pillars[0]?.criteria ?? []).map((criterion) => [
        criterion.key,
        criterion.points,
      ]),
    );

    expect(points["sleep"]).toBeCloseTo(0.7 * 50, 10);
    expect(points["running"]).toBeCloseTo(0.65 * 50, 10);
    expect(points["alcohol"]).toBeCloseTo(0.7 * ((50 * (7 / 5)) / 5 + 30), 10);
    expect(points["weight"]).toBe(0);
    expect(points["gym"]).toBe(0);
  });
});

describe("the weekly history of the score", () => {
  const gymWeek: ScoreSources = {
    ...NOTHING,
    gymDays: [2, 4, 6].map((dayOfMonth) => ({
      date: unsafeCalendarDate(2026, 11, dayOfMonth),
      sets: 9,
    })),
  };

  function healthHistory(sources: ScoreSources) {
    return scoreWeekDates(unsafeCalendarDate(2026, 10, 26), FRIDAY).map(
      ({ date }) => [
        formatCalendarDate(date),
        Math.round(evolutionScore(sources, date).pillars[0]?.points ?? 0),
      ],
    );
  }

  it("counts the gym sessions of each ISO week in the health pillar", () => {
    expect(healthHistory(gymWeek)).toEqual([
      ["2026-11-01", 0],
      ["2026-11-08", 15],
      ["2026-11-13", 15],
    ]);
  });

  it("is recomputed when the gym target changes", () => {
    expect(
      healthHistory({
        ...gymWeek,
        goals: { ...EMPTY_GOALS, weeklyGymSessions: 6 },
      }),
    ).toEqual([
      ["2026-11-01", 0],
      ["2026-11-08", 8],
      ["2026-11-13", 8],
    ]);
  });

  it("scales the earlier health criteria in every week of the history", () => {
    const sleeping: ScoreSources = {
      ...NOTHING,
      sleeps: everyDayOfTheWindow((offset) =>
        testSleep(addDays(FRIDAY, offset), { score: 100 }),
      ),
    };

    expect(healthHistory(sleeping)).toEqual([
      ["2026-11-01", 70],
      ["2026-11-08", 70],
      ["2026-11-13", 70],
    ]);
  });

  const oneBusyWeek: ScoreSources = {
    ...NOTHING,
    days: [outingDay(unsafeCalendarDate(2026, 11, 4), 2)],
    learning: {
      videos: [],
      viewings: Array.from({ length: 9 }, () => ({
        day: unsafeCalendarDate(2026, 11, 5),
        audioLanguage: "english" as const,
      })),
      books: [],
      senseDays: [],
    },
  };

  function history(sources: ScoreSources) {
    return scoreWeekDates(unsafeCalendarDate(2026, 10, 26), FRIDAY).map(
      ({ date }) => {
        const score = evolutionScore(sources, date);
        return [
          formatCalendarDate(date),
          Math.round(score.pillars[1]?.points ?? 0),
          Math.round(score.pillars[2]?.points ?? 0),
        ];
      },
    );
  }

  it("is computed per ISO week with the weekly-capped rules", () => {
    expect(history(oneBusyWeek)).toEqual([
      ["2026-11-01", 0, 0],
      ["2026-11-08", 28, 70],
      ["2026-11-13", 28, 70],
    ]);
  });

  it("is recomputed when a weekly target changes", () => {
    expect(
      history({
        ...oneBusyWeek,
        goals: { ...EMPTY_GOALS, weeklyOutings: 4, weeklyEnglishEpisodes: 9 },
      }),
    ).toEqual([
      ["2026-11-01", 0, 0],
      ["2026-11-08", 28, 35],
      ["2026-11-13", 28, 35],
    ]);
  });

  it("drops a week once it has left the thirty days", () => {
    const later = scoreWeekDates(
      unsafeCalendarDate(2026, 11, 23),
      unsafeCalendarDate(2026, 12, 6),
    ).map(({ date }) =>
      Math.round(evolutionScore(oneBusyWeek, date).pillars[2]?.points ?? 0),
    );

    expect(later).toEqual([70, 0]);
  });
});

describe("scoreSourceSpans", () => {
  it("reaches back to the week before the first ISO week, the first trend and the first window", () => {
    const spans = scoreSourceSpans(addDays(FRIDAY, -7), FRIDAY);

    expect(formatCalendarDate(spans.garmin.from)).toBe("2026-10-08");
    expect(formatCalendarDate(spans.viewings.from)).toBe("2026-10-08");
    expect(formatCalendarDate(spans.gym.from)).toBe("2026-10-08");
    expect(formatCalendarDate(spans.gym.to)).toBe("2026-11-13");
    expect(formatCalendarDate(spans.days.from)).toBe("2026-09-28");
    expect(formatCalendarDate(spans.weights.from)).toBe("2026-09-11");
    expect(
      [spans.garmin.to, spans.viewings.to, spans.days.to, spans.weights.to].map(
        formatCalendarDate,
      ),
    ).toEqual(["2026-11-13", "2026-11-13", "2026-11-13", "2026-11-13"]);
  });
});
