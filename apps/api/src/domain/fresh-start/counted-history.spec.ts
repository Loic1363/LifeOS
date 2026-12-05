import { describe, expect, it } from "vitest";
import { testSleep } from "../../../test/garmin-records.js";
import { BUILT_IN_ROWS } from "../../../test/gym-records.js";
import { outingDay, soberDay, weighedDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import type { Word } from "../learning/vocabulary.js";
import type { AchievementDefinition } from "../milestones/achievements/achievement.js";
import {
  type LifeHistory,
  firstCountedDay,
  scoreSourcesOf,
} from "../milestones/life-history.js";
import {
  NO_MILESTONE_RECORDS,
  milestoneAdditions,
} from "../milestones/milestone-records.js";
import { type ScoreSources, evolutionScore } from "../score/evolution-score.js";
import {
  lifeHistoryCountedFrom,
  marksCountedFrom,
  scoreSourcesCountedFrom,
  wordsCountedFrom,
} from "./counted-history.js";

const TODAY = unsafeCalendarDate(2026, 11, 27);
const START = unsafeCalendarDate(2026, 11, 20);
const FIRST_DAY = addDays(TODAY, -60);

function texts(dates: readonly CalendarDate[]): readonly string[] {
  return dates.map(formatCalendarDate);
}

function sourcesOver(from: CalendarDate, to: CalendarDate): ScoreSources {
  const dates = calendarDateRange(from, to);
  return {
    days: dates.map((date) => outingDay(date)),
    weights: [],
    sleeps: dates.map((date) => testSleep(date, { score: 80 })),
    activities: [],
    gymDays: dates.map((date) => ({ date, sets: 4 })),
    homeOccurrences: [],
    learning: {
      viewings: dates.map((day) => ({ day, audioLanguage: "english" })),
      videos: dates.map((day) => ({ day, durationSeconds: 1200 })),
      books: [dates.map((day, index) => ({ day, page: (index + 1) * 10 }))],
      senseDays: dates,
    },
    goals: EMPTY_GOALS,
  };
}

describe("scoreSourcesCountedFrom", () => {
  const whole = sourcesOver(FIRST_DAY, TODAY);

  it("changes nothing for an installation that never reset", () => {
    expect(scoreSourcesCountedFrom(whole, null)).toBe(whole);
  });

  it("drops what is dated before the start date from every counted source", () => {
    const counted = scoreSourcesCountedFrom(whole, START);

    expect(formatCalendarDate(counted.days[0]?.date ?? TODAY)).toBe(
      "2026-11-20",
    );
    expect(counted.days).toHaveLength(8);
    expect(counted.sleeps).toHaveLength(8);
    expect(counted.gymDays).toHaveLength(8);
    expect(counted.learning.viewings).toHaveLength(8);
    expect(counted.learning.senseDays).toHaveLength(8);
    expect(counted.learning.books[0]).toHaveLength(8);
  });

  it("scores like a new installation that only holds the days since the start", () => {
    const counted = scoreSourcesCountedFrom(whole, START);
    const fresh = sourcesOver(START, TODAY);
    const freshBooks = {
      ...fresh,
      learning: {
        ...fresh.learning,
        books: [
          fresh.learning.books[0]?.map((mark) => ({
            ...mark,
            page: mark.page,
          })) ?? [],
        ],
      },
    };

    const afterReset = evolutionScore(counted, TODAY);
    const newInstallation = evolutionScore(freshBooks, TODAY);

    expect(afterReset.total).toBeCloseTo(newInstallation.total, 9);
    expect(afterReset.total).toBeLessThan(evolutionScore(whole, TODAY).total);
    expect(afterReset.window).toEqual(newInstallation.window);
  });

  it("keeps the 30-day window: the score builds up as the days pass", () => {
    const totals = [0, 7, 15, 29].map((daysLater) => {
      const date = addDays(START, daysLater);
      return evolutionScore(
        scoreSourcesCountedFrom(sourcesOver(FIRST_DAY, date), START),
        date,
      ).total;
    });

    expect(totals[0]).toBeGreaterThan(0);
    expect(totals[1]).toBeGreaterThan(totals[0] ?? 0);
    expect(totals[2]).toBeGreaterThan(totals[1] ?? 0);
    expect(totals[3]).toBeGreaterThan(totals[2] ?? 0);
  });

  it("keeps the whole weight history for the trend and only counts a weight entered since the start", () => {
    const weights = calendarDateRange(FIRST_DAY, addDays(START, -1)).map(
      (date, index) => ({ date, weightKg: 100 - index * 0.05 }),
    );
    const withWeights = { ...whole, weights };

    const counted = scoreSourcesCountedFrom(withWeights, START);
    const weight = evolutionScore(counted, TODAY)
      .pillars.flatMap((pillar) => pillar.criteria)
      .find((criterion) => criterion.key === "weight");

    expect(counted.weights).toBe(weights);
    expect(weight?.inputs).toMatchObject({ weightKg: null, weightDate: null });

    const entered = scoreSourcesCountedFrom(
      { ...whole, weights: [...weights, { date: START, weightKg: 97 }] },
      START,
    );
    const afterEntry = evolutionScore(entered, TODAY)
      .pillars.flatMap((pillar) => pillar.criteria)
      .find((criterion) => criterion.key === "weight");

    expect(afterEntry?.inputs).toMatchObject({ weightKg: 97 });
  });
});

describe("marksCountedFrom", () => {
  const marks = [
    { day: unsafeCalendarDate(2026, 11, 10), page: 40 },
    { day: unsafeCalendarDate(2026, 11, 18), page: 120 },
    { day: unsafeCalendarDate(2026, 11, 21), page: 150 },
    { day: unsafeCalendarDate(2026, 11, 25), page: 190 },
  ];

  it("counts the pages read since the start, not the page reached before it", () => {
    expect(marksCountedFrom(marks, START)).toEqual([
      { day: unsafeCalendarDate(2026, 11, 21), page: 30 },
      { day: unsafeCalendarDate(2026, 11, 25), page: 70 },
    ]);
  });

  it("keeps a book started after the start as it is", () => {
    expect(marksCountedFrom(marks.slice(2), START)).toEqual(marks.slice(2));
  });
});

function word(id: number, senses: readonly (readonly string[])[]): Word {
  return {
    id,
    term: `word-${String(id)}`,
    phonetic: null,
    audioId: null,
    sourceUrl: null,
    senses: senses.map((days, senseIndex) => ({
      id: id * 10 + senseIndex,
      partOfSpeech: "noun",
      definition: "a thing",
      translation: "une chose",
      example: null,
      source: "dictionary",
      ownNote: null,
      sightings: days.map((day, index) => ({
        id: id * 100 + senseIndex * 10 + index,
        place: { kind: "book", bookId: 1, title: "A book", page: null },
        day: unsafeCalendarDate(
          Number(day.slice(0, 4)),
          Number(day.slice(5, 7)),
          Number(day.slice(8, 10)),
        ),
        line: null,
        contextNote: null,
      })),
    })),
  };
}

describe("wordsCountedFrom", () => {
  it("keeps the senses first met since the start and drops the others", () => {
    const words = [
      word(1, [["2026-11-10", "2026-11-22"]]),
      word(2, [["2026-11-21"]]),
      word(3, [["2026-11-05"], ["2026-11-24"]]),
    ];

    const counted = wordsCountedFrom(words, START);

    expect(counted.map((entry) => entry.id)).toEqual([2, 3]);
    expect(counted[1]?.senses).toHaveLength(1);
  });
});

const NO_HISTORY: LifeHistory = {
  days: [],
  sleeps: [],
  summaries: [],
  activities: [],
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

const HISTORY: LifeHistory = {
  ...NO_HISTORY,
  days: calendarDateRange(FIRST_DAY, TODAY).map(soberDay),
  sleeps: calendarDateRange(FIRST_DAY, TODAY).map((date) =>
    testSleep(date, { score: 80 }),
  ),
};

const DAYS_LOGGED: AchievementDefinition = {
  id: "days-logged",
  family: "days-logged",
  category: "logging",
  name: "Days logged",
  description: "Days with something logged.",
  tiers: [
    { tier: "bronze", threshold: 3 },
    { tier: "silver", threshold: 30 },
  ],
  parameters: {},
};

describe("lifeHistoryCountedFrom", () => {
  it("changes nothing for an installation that never reset", () => {
    expect(lifeHistoryCountedFrom(HISTORY, null)).toBe(HISTORY);
    expect(formatCalendarDate(firstCountedDay(HISTORY) ?? TODAY)).toBe(
      formatCalendarDate(FIRST_DAY),
    );
  });

  it("starts the experience at the start date, even without data on that day", () => {
    const quietStart: LifeHistory = {
      ...HISTORY,
      days: HISTORY.days.filter(
        (day) => formatCalendarDate(day.date) !== "2026-11-20",
      ),
      sleeps: [],
    };

    const { dailyXp } = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      lifeHistoryCountedFrom(quietStart, START),
      [],
      TODAY,
    );

    expect(texts(dailyXp.map((day) => day.date))).toEqual([
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
    ]);
  });

  it("gives each frozen day the score of the days since the start only", () => {
    const counted = lifeHistoryCountedFrom(HISTORY, START);
    const { dailyXp } = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      counted,
      [],
      TODAY,
    );
    const whole = milestoneAdditions(NO_MILESTONE_RECORDS, HISTORY, [], TODAY);
    const first = dailyXp[0];
    const sameDayBefore = whole.dailyXp.find(
      (day) => formatCalendarDate(day.date) === "2026-11-20",
    );

    expect(first?.score).toBeLessThan(sameDayBefore?.score ?? 0);
    expect(scoreSourcesOf(counted).weightCountedFrom).toEqual(START);
  });

  it("grants nothing for the history kept from before the start", () => {
    const whole = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      HISTORY,
      [DAYS_LOGGED],
      TODAY,
    );
    const counted = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      lifeHistoryCountedFrom(HISTORY, START),
      [DAYS_LOGGED],
      TODAY,
    );

    expect(whole.unlockedTiers.map((tier) => tier.tier)).toEqual([
      "bronze",
      "silver",
    ]);
    expect(counted.unlockedTiers.map((tier) => tier.tier)).toEqual(["bronze"]);
    expect(texts(counted.unlockedTiers.map((tier) => tier.unlockedOn))).toEqual(
      ["2026-11-22"],
    );
  });

  it("evaluates the traits from the first complete week after the start", () => {
    const later = addDays(TODAY, 10);
    const history: LifeHistory = {
      ...HISTORY,
      days: calendarDateRange(FIRST_DAY, later).map(soberDay),
    };

    const { traitWeeks } = milestoneAdditions(
      NO_MILESTONE_RECORDS,
      lifeHistoryCountedFrom(history, START),
      [],
      later,
    );

    expect([
      ...new Set(texts(traitWeeks.map((week) => week.weekStart))),
    ]).toEqual(["2026-11-23", "2026-11-30"]);
  });

  it("keeps the whole weight history and the kept history beside the counted days", () => {
    const history: LifeHistory = {
      ...NO_HISTORY,
      days: [
        weighedDay(addDays(START, -3), 101),
        { ...weighedDay(addDays(START, -1), 100.4), weightEstimated: true },
        weighedDay(START, 100),
      ],
    };

    const counted = lifeHistoryCountedFrom(history, START);

    expect(counted.days).toHaveLength(1);
    expect(counted.keptHistory).toBe(history);
    expect(scoreSourcesOf(counted).weights).toEqual([
      { date: addDays(START, -3), weightKg: 101, estimated: false },
      { date: addDays(START, -1), weightKg: 100.4, estimated: true },
      { date: START, weightKg: 100, estimated: false },
    ]);
  });
});
