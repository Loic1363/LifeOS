import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import {
  BUILT_IN_ROWS,
  PUSH_UP,
  repsSet,
  setsOf,
} from "../../../test/gym-records.js";
import { soberDay, weighedDay } from "../../../test/score-days.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { emptyDayLog } from "../day/day-log.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import {
  type LifeHistory,
  achievementHistoryOf,
  firstDataDay,
  scoreSourcesOf,
  traitSourcesOf,
} from "./life-history.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);

const NOTHING: LifeHistory = {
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

describe("achievementHistoryOf", () => {
  it("carries the birthday and the day it is read on", () => {
    const history = achievementHistoryOf(
      { ...NOTHING, birthday: { month: 6, day: 15 } },
      [],
      TODAY,
    );

    expect(history.birthday).toEqual({ month: 6, day: 15 });
    expect(history.today).toEqual(TODAY);
    expect(achievementHistoryOf(NOTHING, [], TODAY).birthday).toBeNull();
  });
});

describe("firstDataDay", () => {
  it("is the first logged day or the first synced day, whichever comes first", () => {
    expect(
      firstDataDay({
        ...NOTHING,
        days: [emptyDayLog(addDays(TODAY, -30)), soberDay(addDays(TODAY, -9))],
        sleeps: [testSleep(addDays(TODAY, -12))],
      }),
    ).toEqual(addDays(TODAY, -12));
    expect(
      firstDataDay({
        ...NOTHING,
        days: [soberDay(addDays(TODAY, -9))],
        summaries: [testDailySummary(addDays(TODAY, -5))],
        activities: [testActivity(1, addDays(TODAY, -7))],
      }),
    ).toEqual(addDays(TODAY, -9));
  });

  it("does not exist without data", () => {
    expect(firstDataDay(NOTHING)).toBeNull();
  });
});

describe("sources of the score and of the traits", () => {
  const history: LifeHistory = {
    ...NOTHING,
    days: [weighedDay(addDays(TODAY, -2), 101.2), soberDay(addDays(TODAY, -1))],
    workouts: [
      {
        id: 1,
        day: addDays(TODAY, -1),
        routineId: null,
        startMinute: null,
        durationSeconds: null,
        notes: null,
        sets: setsOf(4, repsSet(PUSH_UP, 10)),
      },
    ],
    series: [
      {
        id: 1,
        episodes: [{ id: 11, season: 1 }],
        viewings: [
          {
            id: 1,
            episodeId: 11,
            day: addDays(TODAY, -1),
            audioLanguage: "english",
            subtitles: "english",
          },
        ],
      },
    ],
    books: [
      {
        id: 1,
        language: "english",
        pageCount: 300,
        status: "in_progress",
        finishedOn: null,
        marks: [{ day: addDays(TODAY, -1), page: 40 }],
      },
    ],
  };

  it("derives the weigh-ins, the sets per day and the learning entries", () => {
    const sources = scoreSourcesOf(history);

    expect(sources.weights).toEqual([
      { date: addDays(TODAY, -2), weightKg: 101.2 },
    ]);
    expect(sources.gymDays).toEqual([{ date: addDays(TODAY, -1), sets: 4 }]);
    expect(sources.learning.viewings).toHaveLength(1);
    expect(sources.learning.books).toEqual([
      [{ day: addDays(TODAY, -1), page: 40 }],
    ]);
  });

  it("hands the same figures to the traits", () => {
    const sources = traitSourcesOf(history);

    expect(sources.weights).toEqual(scoreSourcesOf(history).weights);
    expect(sources.gymDays).toEqual(scoreSourcesOf(history).gymDays);
    expect(sources.summaries).toEqual([]);
  });
});
