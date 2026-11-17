import { describe, expect, it } from "vitest";
import { testSleep } from "../../../../test/garmin-records.js";
import { soberDay } from "../../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../../goals/goals.js";
import { NO_DATA, measured } from "./trait.js";
import {
  type TraitSources,
  type TraitWeek,
  evaluateWeeks,
  firstCompleteWeekStart,
  lastEndedWeekStart,
  latestStates,
  stateAfter,
  weeksToEvaluate,
} from "./trait-weeks.js";

const MONDAY = unsafeCalendarDate(2026, 11, 9);
const HOUR = 3600;

const NO_SOURCES: TraitSources = {
  days: [],
  weights: [],
  sleeps: [],
  summaries: [],
  activities: [],
  gymDays: [],
  learning: { viewings: [], books: [], senseDays: [] },
  goals: EMPTY_GOALS,
};

function texts(dates: readonly CalendarDate[]): readonly string[] {
  return dates.map(formatCalendarDate);
}

function sleepWeek(weekStart: CalendarDate, state: number): TraitWeek {
  return {
    weekStart,
    trait: "sleep",
    state,
    reading: measured(6.5, 6, 7),
  };
}

function nightsOf(weekStart: CalendarDate, hours: number) {
  return Array.from({ length: 7 }, (_, index) =>
    testSleep(addDays(weekStart, index), { totalSeconds: hours * HOUR }),
  );
}

describe("weeks to evaluate", () => {
  it("starts at the first complete week", () => {
    expect(formatCalendarDate(firstCompleteWeekStart(MONDAY))).toBe(
      "2026-11-09",
    );
    expect(formatCalendarDate(firstCompleteWeekStart(addDays(MONDAY, 1)))).toBe(
      "2026-11-16",
    );
  });

  it("ends at the week that ended before the current one", () => {
    expect(formatCalendarDate(lastEndedWeekStart(addDays(MONDAY, 7)))).toBe(
      "2026-11-09",
    );
    expect(formatCalendarDate(lastEndedWeekStart(addDays(MONDAY, 6)))).toBe(
      "2026-11-02",
    );
  });

  it("lists every week from the first complete one on the first run", () => {
    expect(
      texts(weeksToEvaluate(null, addDays(MONDAY, -15), addDays(MONDAY, 8))),
    ).toEqual(["2026-10-26", "2026-11-02", "2026-11-09"]);
  });

  it("continues after the last evaluated week and lists nothing before Monday", () => {
    expect(
      texts(weeksToEvaluate(addDays(MONDAY, -7), null, addDays(MONDAY, 7))),
    ).toEqual(["2026-11-09"]);
    expect(weeksToEvaluate(MONDAY, null, addDays(MONDAY, 13))).toEqual([]);
    expect(weeksToEvaluate(null, null, MONDAY)).toEqual([]);
  });
});

describe("stateAfter", () => {
  it("takes the computed state directly at the first evaluation with data", () => {
    expect(stateAfter("sleep", measured(7.5, 6, 7), [])).toBe(2);
    expect(stateAfter("sleep", measured(5, 6, 7), [])).toBe(0);
  });

  it("takes the computed state directly after weeks without data only", () => {
    const earlier: readonly TraitWeek[] = [
      { weekStart: MONDAY, trait: "sleep", state: 1, reading: NO_DATA },
    ];

    expect(stateAfter("sleep", measured(5, 6, 7), earlier)).toBe(0);
  });

  it("moves one step at most afterwards", () => {
    expect(
      stateAfter("sleep", measured(7.5, 6, 7), [sleepWeek(MONDAY, 0)]),
    ).toBe(1);
    expect(stateAfter("sleep", measured(5, 6, 7), [sleepWeek(MONDAY, 2)])).toBe(
      1,
    );
    expect(
      stateAfter("sleep", measured(6.5, 6, 7), [sleepWeek(MONDAY, 1)]),
    ).toBe(1);
  });

  it("keeps the last state without data", () => {
    expect(stateAfter("sleep", NO_DATA, [sleepWeek(MONDAY, 2)])).toBe(2);
    expect(stateAfter("sleep", NO_DATA, [])).toBe(1);
    expect(stateAfter("learning", NO_DATA, [])).toBe(0);
  });

  it("follows the latest week of the same trait", () => {
    const earlier: readonly TraitWeek[] = [
      sleepWeek(addDays(MONDAY, 7), 2),
      sleepWeek(MONDAY, 0),
      { ...sleepWeek(addDays(MONDAY, 14), 0), trait: "gym" },
    ];

    expect(stateAfter("sleep", measured(5, 6, 7), earlier)).toBe(1);
  });
});

describe("evaluateWeeks", () => {
  it("evaluates the six traits of each week in order, each week building on the one before", () => {
    const secondWeek = addDays(MONDAY, 7);
    const thirdWeek = addDays(MONDAY, 14);
    const sources: TraitSources = {
      ...NO_SOURCES,
      sleeps: [
        ...nightsOf(addDays(MONDAY, -7), 5),
        ...nightsOf(MONDAY, 5),
        ...nightsOf(secondWeek, 9),
        ...nightsOf(thirdWeek, 9),
      ],
    };

    const weeks = evaluateWeeks(sources, [MONDAY, secondWeek, thirdWeek], []);
    const sleep = weeks.filter((week) => week.trait === "sleep");

    expect(weeks).toHaveLength(18);
    expect(sleep.map((week) => week.state)).toEqual([0, 1, 2]);
    expect(sleep.map((week) => week.reading.value)).toEqual([5, 7, 9]);
  });

  it("stores a week without data with the state it keeps", () => {
    const weeks = evaluateWeeks(
      { ...NO_SOURCES, days: [soberDay(MONDAY)] },
      [MONDAY],
      [sleepWeek(addDays(MONDAY, -7), 2)],
    );

    expect(weeks.find((week) => week.trait === "sleep")).toMatchObject({
      state: 2,
      reading: { kind: "no_data" },
    });
    expect(weeks.find((week) => week.trait === "social")).toMatchObject({
      state: 0,
      reading: { kind: "measured", value: 0 },
    });
    expect(weeks.find((week) => week.trait === "weight")).toMatchObject({
      state: 1,
      reading: { kind: "no_target" },
    });
  });
});

describe("latestStates", () => {
  it("gives the latest week of each trait that has one", () => {
    const latest = latestStates([
      sleepWeek(MONDAY, 0),
      sleepWeek(addDays(MONDAY, 7), 1),
      { ...sleepWeek(MONDAY, 2), trait: "gym" },
    ]);

    expect(
      latest.map((week) => [
        week.trait,
        week.state,
        texts([week.weekStart])[0],
      ]),
    ).toEqual([
      ["sleep", 1, "2026-11-16"],
      ["gym", 2, "2026-11-09"],
    ]);
  });
});
