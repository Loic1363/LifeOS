import { describe, expect, it } from "vitest";
import {
  testActivity,
  testDailySummary,
  testSleep,
} from "../../../test/garmin-records.js";
import { testWorkout } from "../../../test/gym-records.js";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  BEST_SLEEP_NIGHTS,
  bestRunningWeek,
  bestSleep,
  bestSleepWindow,
  longestRun,
  longestStreak,
  lowestWeight,
  mostGymSessions,
  mostSteps,
} from "./records.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);

const text = (date: CalendarDate | undefined): string | null =>
  date === undefined ? null : formatCalendarDate(date);

describe("longestRun", () => {
  it("is the run with the greatest distance, with its day", () => {
    const record = longestRun([
      testActivity(1, addDays(TODAY, -40), { distanceM: 8000 }),
      testActivity(2, addDays(TODAY, -12), { distanceM: 12350.4 }),
      testActivity(3, addDays(TODAY, -2), { distanceM: 10000 }),
    ]);

    expect(record).toEqual({
      activityId: 2,
      date: addDays(TODAY, -12),
      distanceM: 12350.4,
    });
  });

  it("counts trail runs and leaves out every other activity", () => {
    const record = longestRun([
      testActivity(1, addDays(TODAY, -9), {
        typeKey: "cycling",
        distanceM: 42000,
      }),
      testActivity(2, addDays(TODAY, -8), {
        typeKey: "trail_running",
        distanceM: 9000,
      }),
      testActivity(3, addDays(TODAY, -7), { distanceM: 6000 }),
    ]);

    expect(record?.activityId).toBe(2);
  });

  it("goes to the most recent of two runs of the same distance", () => {
    const older = testActivity(1, addDays(TODAY, -30), { distanceM: 10000 });
    const newer = testActivity(2, addDays(TODAY, -3), { distanceM: 10000 });

    expect(longestRun([older, newer])?.activityId).toBe(2);
    expect(longestRun([newer, older])?.activityId).toBe(2);
  });

  it("is absent without a run that has a distance", () => {
    expect(longestRun([])).toBeNull();
    expect(
      longestRun([
        testActivity(1, TODAY, { typeKey: "walking", distanceM: 5000 }),
        { ...testActivity(2, TODAY), distanceM: null },
        { ...testActivity(3, TODAY), distanceM: 0 },
      ]),
    ).toBeNull();
  });
});

describe("bestSleep", () => {
  it("looks at the 30 nights ending today", () => {
    expect(BEST_SLEEP_NIGHTS).toBe(30);
    const window = bestSleepWindow(TODAY);

    expect(text(window.from)).toBe("2026-10-15");
    expect(text(window.to)).toBe("2026-11-13");
  });

  it("is the night with the highest score", () => {
    expect(
      bestSleep(
        [
          testSleep(addDays(TODAY, -20), { score: 81 }),
          testSleep(addDays(TODAY, -10), { score: 91 }),
          testSleep(addDays(TODAY, -1), { score: 78 }),
        ],
        TODAY,
      ),
    ).toEqual({ date: addDays(TODAY, -10), score: 91 });
  });

  it("includes both ends of the window and nothing outside", () => {
    const first = testSleep(addDays(TODAY, -29), { score: 80 });
    const tooOld = testSleep(addDays(TODAY, -30), { score: 99 });
    const tomorrow = testSleep(addDays(TODAY, 1), { score: 98 });
    const today = testSleep(TODAY, { score: 70 });

    expect(bestSleep([tooOld, first, today, tomorrow], TODAY)).toEqual({
      date: addDays(TODAY, -29),
      score: 80,
    });
  });

  it("goes to the most recent of two nights with the same score", () => {
    const nights = [
      testSleep(addDays(TODAY, -12), { score: 88 }),
      testSleep(addDays(TODAY, -4), { score: 88 }),
    ];

    expect(text(bestSleep(nights, TODAY)?.date)).toBe("2026-11-09");
    expect(text(bestSleep([...nights].reverse(), TODAY)?.date)).toBe(
      "2026-11-09",
    );
  });

  it("is absent without a scored night", () => {
    expect(bestSleep([], TODAY)).toBeNull();
    expect(bestSleep([{ ...testSleep(TODAY), score: null }], TODAY)).toBeNull();
  });
});

describe("longestStreak", () => {
  it("is the longest run of logged days", () => {
    expect(longestStreak({ current: 2, longest: 39 })).toEqual({ days: 39 });
  });

  it("is absent before any logged day", () => {
    expect(longestStreak({ current: 0, longest: 0 })).toBeNull();
  });
});

describe("lowestWeight", () => {
  it("is the lowest weighed-in weight, with its day", () => {
    expect(
      lowestWeight([
        { date: addDays(TODAY, -30), weightKg: 101.4 },
        { date: addDays(TODAY, -9), weightKg: 99.2 },
        { date: TODAY, weightKg: 99.6 },
      ]),
    ).toEqual({ date: addDays(TODAY, -9), weightKg: 99.2 });
  });

  it("leaves out estimated weights", () => {
    expect(
      lowestWeight([
        { date: addDays(TODAY, -5), weightKg: 97, estimated: true },
        { date: addDays(TODAY, -3), weightKg: 99.8 },
      ]),
    ).toEqual({ date: addDays(TODAY, -3), weightKg: 99.8 });
  });

  it("goes to the most recent of two equal weights, today included", () => {
    expect(
      lowestWeight([
        { date: addDays(TODAY, -20), weightKg: 99 },
        { date: TODAY, weightKg: 99 },
      ]),
    ).toEqual({ date: TODAY, weightKg: 99 });
  });

  it("is absent without a weigh-in", () => {
    expect(lowestWeight([])).toBeNull();
    expect(
      lowestWeight([{ date: TODAY, weightKg: 98, estimated: true }]),
    ).toBeNull();
  });
});

describe("mostSteps", () => {
  it("is the day with the most steps, today counted so far", () => {
    expect(
      mostSteps([
        testDailySummary(addDays(TODAY, -400), { steps: 21000 }),
        testDailySummary(addDays(TODAY, -2), { steps: 18000 }),
        testDailySummary(TODAY, { steps: 24512 }),
      ]),
    ).toEqual({ date: TODAY, steps: 24512 });
  });

  it("goes to the most recent of two equal days", () => {
    expect(
      mostSteps([
        testDailySummary(addDays(TODAY, -8), { steps: 15000 }),
        testDailySummary(addDays(TODAY, -1), { steps: 15000 }),
      ]),
    ).toEqual({ date: addDays(TODAY, -1), steps: 15000 });
  });

  it("is absent without a day that has steps", () => {
    expect(mostSteps([])).toBeNull();
    expect(
      mostSteps([
        testDailySummary(TODAY, { steps: null }),
        testDailySummary(addDays(TODAY, -1), { steps: 0 }),
      ]),
    ).toBeNull();
  });
});

describe("bestRunningWeek", () => {
  const MONDAY = unsafeCalendarDate(2026, 11, 9);
  const SUNDAY_BEFORE = addDays(MONDAY, -1);

  it("adds the runs of each ISO week and is dated on the last run of the best week", () => {
    const record = bestRunningWeek([
      testActivity(1, addDays(SUNDAY_BEFORE, -6), { distanceM: 8000 }),
      testActivity(2, SUNDAY_BEFORE, { distanceM: 9000 }),
      testActivity(3, MONDAY, { distanceM: 5000 }),
      testActivity(4, addDays(MONDAY, 2), { distanceM: 6000.04 }),
      testActivity(5, addDays(MONDAY, 3), {
        typeKey: "cycling",
        distanceM: 40000,
      }),
    ]);

    expect(record).toEqual({ date: SUNDAY_BEFORE, distanceM: 17000 });
  });

  it("rounds the distance of the week to a tenth of a metre", () => {
    expect(
      bestRunningWeek([
        testActivity(1, MONDAY, { distanceM: 5000.04 }),
        testActivity(2, addDays(MONDAY, 1), { distanceM: 5000.03 }),
      ]),
    ).toEqual({ date: addDays(MONDAY, 1), distanceM: 10000.1 });
  });

  it("goes to the most recent of two equal weeks", () => {
    expect(
      bestRunningWeek([
        testActivity(1, addDays(MONDAY, -10), { distanceM: 10000 }),
        testActivity(2, MONDAY, { distanceM: 10000 }),
      ]),
    ).toEqual({ date: MONDAY, distanceM: 10000 });
  });

  it("is absent without a run that has a distance", () => {
    expect(bestRunningWeek([])).toBeNull();
    expect(
      bestRunningWeek([testActivity(1, MONDAY, { distanceM: null })]),
    ).toBeNull();
  });
});

describe("mostGymSessions", () => {
  const MONDAY = unsafeCalendarDate(2026, 11, 9);

  it("counts the workouts of each ISO week and is dated on the last workout of the best week", () => {
    expect(
      mostGymSessions([
        testWorkout(addDays(MONDAY, -7)),
        testWorkout(addDays(MONDAY, -5)),
        testWorkout(addDays(MONDAY, -5)),
        testWorkout(addDays(MONDAY, -1)),
        testWorkout(MONDAY),
        testWorkout(addDays(MONDAY, 2)),
      ]),
    ).toEqual({ date: addDays(MONDAY, -1), sessions: 4 });
  });

  it("goes to the most recent of two equal weeks", () => {
    expect(
      mostGymSessions([
        testWorkout(addDays(MONDAY, -14)),
        testWorkout(addDays(MONDAY, 4)),
      ]),
    ).toEqual({ date: addDays(MONDAY, 4), sessions: 1 });
  });

  it("is absent without a workout", () => {
    expect(mostGymSessions([])).toBeNull();
  });
});
