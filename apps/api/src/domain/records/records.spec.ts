import { describe, expect, it } from "vitest";
import { testActivity, testSleep } from "../../../test/garmin-records.js";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  BEST_SLEEP_NIGHTS,
  bestSleep,
  bestSleepWindow,
  longestRun,
  longestStreak,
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
