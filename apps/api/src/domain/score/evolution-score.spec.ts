import { describe, expect, it } from "vitest";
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
  learning: {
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
      ["sleep", "alcohol", "running", "weight"],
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
        learning: {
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
      learning: {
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
      100, 100, 100, 0,
    ]);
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

describe("the weekly history of the score", () => {
  const oneBusyWeek: ScoreSources = {
    ...NOTHING,
    days: [outingDay(unsafeCalendarDate(2026, 11, 4), 2)],
    learning: {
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
    expect(formatCalendarDate(spans.days.from)).toBe("2026-09-28");
    expect(formatCalendarDate(spans.weights.from)).toBe("2026-09-11");
    expect(
      [spans.garmin.to, spans.viewings.to, spans.days.to, spans.weights.to].map(
        formatCalendarDate,
      ),
    ).toEqual(["2026-11-13", "2026-11-13", "2026-11-13", "2026-11-13"]);
  });
});
