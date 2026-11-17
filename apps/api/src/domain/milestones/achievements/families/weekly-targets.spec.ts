import { describe, expect, it } from "vitest";
import {
  daysAgo,
  episodePlace,
  historyBook,
  historyViewing,
  historyWith,
  historyWord,
  historyWorkout,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { testActivity } from "../../../../../test/garmin-records.js";
import { PUSH_UP, repsSet, setsOf } from "../../../../../test/gym-records.js";
import {
  drinkingDay,
  outingDay,
  soberDay,
} from "../../../../../test/score-days.js";
import { calendarDateRange } from "../../../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../../../goals/goals.js";

const FIRST_DAY = soberDay(daysAgo(22));

function weeks(target: string, history = HISTORY) {
  return pointsOf("weeks-at-target", history, { target });
}

const HISTORY = historyWith({
  days: [
    FIRST_DAY,
    outingDay(daysAgo(14), 2),
    drinkingDay(daysAgo(13), 8),
    ...calendarDateRange(daysAgo(8), daysAgo(4)).map(soberDay),
    outingDay(daysAgo(3), 1),
    drinkingDay(daysAgo(2), 7),
    outingDay(daysAgo(1), 3),
  ],
  activities: [
    testActivity(1, daysAgo(14), { distanceM: 9500 }),
    testActivity(2, daysAgo(8), { distanceM: 12000 }),
    testActivity(3, daysAgo(3), { distanceM: 8000 }),
    testActivity(4, daysAgo(0), { distanceM: 25000 }),
  ],
  workouts: [
    historyWorkout(1, daysAgo(8), setsOf(3, repsSet(PUSH_UP, 10))),
    historyWorkout(2, daysAgo(6), setsOf(3, repsSet(PUSH_UP, 10))),
    historyWorkout(3, daysAgo(4), setsOf(3, repsSet(PUSH_UP, 10))),
    historyWorkout(4, daysAgo(3), setsOf(2, repsSet(PUSH_UP, 10))),
  ],
  series: [
    {
      id: 1,
      episodes: [{ id: 11, season: 1 }],
      viewings: [
        ...[8, 7, 6, 5, 4].map((ago, index) =>
          historyViewing(index + 1, 11, daysAgo(ago)),
        ),
        historyViewing(9, 11, daysAgo(15), { audioLanguage: "french" }),
      ],
    },
  ],
  books: [
    historyBook(1, {
      marks: [
        { day: daysAgo(15), page: 60 },
        { day: daysAgo(8), page: 100 },
        { day: daysAgo(2), page: 160 },
      ],
    }),
  ],
  words: Array.from({ length: 30 }, (_, index) =>
    historyWord(index + 1, [[episodePlace(1), daysAgo(8)]]),
  ),
  goals: { ...EMPTY_GOALS, weeklyRunningKm: 20 },
});

describe("weeks-at-target", () => {
  it("counts the ended weeks at the running goal, dated at their Sunday", () => {
    expect(weeks("running")).toEqual([["2026-11-15", 1]]);
  });

  it("uses the distance of the score without a running goal", () => {
    expect(weeks("running", { ...HISTORY, goals: EMPTY_GOALS })).toEqual([
      ["2026-11-08", 1],
      ["2026-11-15", 2],
    ]);
  });

  it("counts the weeks at the gym target, sessions only", () => {
    expect(weeks("gym")).toEqual([["2026-11-15", 1]]);
    expect(
      weeks("gym", {
        ...HISTORY,
        goals: { ...EMPTY_GOALS, weeklyGymSessions: 4 },
      }),
    ).toEqual([]);
  });

  it("counts the weeks at the outings target", () => {
    expect(weeks("outings")).toEqual([["2026-11-08", 1]]);
  });

  it("counts the weeks at the episodes, pages and vocabulary targets", () => {
    expect(weeks("episodes")).toEqual([["2026-11-15", 1]]);
    expect(weeks("pages")).toEqual([["2026-11-15", 1]]);
    expect(weeks("words")).toEqual([["2026-11-15", 1]]);
  });

  it("counts the logged weeks at or under the drink limit", () => {
    expect(weeks("drink-limit")).toEqual([
      ["2026-11-01", 1],
      ["2026-11-15", 2],
    ]);
  });

  it("counts the weeks with the targeted number of alcohol-free days", () => {
    expect(weeks("alcohol-free-days")).toEqual([["2026-11-15", 1]]);
  });

  it("never counts the week in progress", () => {
    expect(weeks("outings").some(([date]) => date > "2026-11-15")).toBe(false);
  });

  it("is empty without any data", () => {
    expect(weeks("running", historyWith())).toEqual([]);
  });
});

describe("weeks-at-target-in-a-row", () => {
  it("is the longest run of consecutive weeks at the target", () => {
    expect(
      pointsOf(
        "weeks-at-target-in-a-row",
        { ...HISTORY, goals: EMPTY_GOALS },
        { target: "running" },
      ),
    ).toEqual([
      ["2026-11-08", 1],
      ["2026-11-15", 2],
    ]);
    expect(
      pointsOf("weeks-at-target-in-a-row", HISTORY, { target: "drink-limit" }),
    ).toEqual([["2026-11-01", 1]]);
  });
});
