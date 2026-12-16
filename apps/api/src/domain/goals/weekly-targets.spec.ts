import { describe, expect, it } from "vitest";
import { testActivity } from "../../../test/garmin-records.js";
import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import { EMPTY_GOALS, type Goals } from "./goals.js";
import {
  type WeeklyTargetsInput,
  pagesReadIn,
  weeklyTargets,
  wholeEnglishEpisodes,
} from "./weekly-targets.js";

const WEEK = { year: 2026, week: 50 };
const FORTY_MINUTES = 2400;

function date(text: string): CalendarDate {
  const result = parseCalendarDate(text);
  if (!result.ok) {
    throw new Error(`${text} is not a date`);
  }
  return result.value;
}

function dayWithWater(text: string): DayLog {
  return {
    ...emptyDayLog(date(text)),
    drinks: [{ type: "water", sizeMl: 500, quantity: 1, abvPercent: null }],
  };
}

function dayWithBeers(text: string, quantity: number): DayLog {
  return {
    ...emptyDayLog(date(text)),
    drinks: [{ type: "beer", sizeMl: 500, quantity, abvPercent: 5 }],
  };
}

function input(
  overrides: Partial<WeeklyTargetsInput> = {},
): WeeklyTargetsInput {
  return {
    week: WEEK,
    through: date("2026-12-13"),
    goals: EMPTY_GOALS,
    days: [],
    gymDays: [],
    viewings: [],
    videos: [],
    books: [],
    activities: [],
    ...overrides,
  };
}

describe("a week that starts before the first counted day", () => {
  it("counts from that day, and keeps the dates of the week", () => {
    const result = weeklyTargets(
      input({
        countedFrom: date("2026-12-10"),
        days: [dayWithBeers("2026-12-08", 3), dayWithBeers("2026-12-11", 2)],
        gymDays: [
          { date: date("2026-12-09"), sets: 12 },
          { date: date("2026-12-10"), sets: 9 },
        ],
      }),
    );

    expect(result.from).toEqual(date("2026-12-07"));
    expect(result.drinks.count).toBe(2);
    expect(result.targets.find(({ key }) => key === "gym")?.amount).toBe(1);
  });

  it("counts the whole week when that day is before Monday", () => {
    const result = weeklyTargets(
      input({
        countedFrom: date("2026-11-25"),
        days: [dayWithBeers("2026-12-08", 3)],
      }),
    );

    expect(result.drinks.count).toBe(3);
  });
});

function targetOf(overrides: Partial<WeeklyTargetsInput>, key: string) {
  return weeklyTargets(input(overrides)).targets.find(
    (target) => target.key === key,
  );
}

describe("the week of the weekly targets", () => {
  it("runs from Monday to Sunday and counts through the given day", () => {
    const result = weeklyTargets(input({ through: date("2026-12-10") }));

    expect(result.week).toEqual(WEEK);
    expect(formatCalendarDate(result.from)).toBe("2026-12-07");
    expect(formatCalendarDate(result.to)).toBe("2026-12-13");
    expect(formatCalendarDate(result.through)).toBe("2026-12-10");
  });

  it("lists gym, English episodes, reading and alcohol-free days, in that order", () => {
    expect(weeklyTargets(input()).targets.map((target) => target.key)).toEqual([
      "gym",
      "englishEpisodes",
      "reading",
      "alcoholFreeDays",
    ]);
  });
});

describe("a target without a goal", () => {
  it("uses the default target the score counts against", () => {
    const result = weeklyTargets(input());

    expect(result.targets.map((target) => target.target)).toEqual([
      3, 5, 100, 5,
    ]);
    expect(result.drinks.limit).toBe(7);
  });

  it("uses the goals when they are set", () => {
    const goals: Goals = {
      ...EMPTY_GOALS,
      weeklyGymSessions: 4,
      weeklyEnglishEpisodes: 3,
      weeklyPagesRead: 70,
      weeklyAlcoholFreeDays: 0,
      weeklyDrinkLimit: 0,
    };
    const result = weeklyTargets(input({ goals }));

    expect(result.targets.map((target) => target.target)).toEqual([
      4, 3, 70, 0,
    ]);
    expect(result.drinks.limit).toBe(0);
  });
});

describe("the gym sessions", () => {
  it("counts the days with a session of the week through the given day", () => {
    const gymDays = [
      { date: date("2026-12-06"), sets: 9 },
      { date: date("2026-12-07"), sets: 9 },
      { date: date("2026-12-08"), sets: 2 },
      { date: date("2026-12-09"), sets: 3 },
      { date: date("2026-12-11"), sets: 12 },
    ];

    expect(
      targetOf({ gymDays, through: date("2026-12-10") }, "gym")?.amount,
    ).toBe(2);
    expect(targetOf({ gymDays }, "gym")?.amount).toBe(3);
  });
});

describe("the English episodes", () => {
  const span = { from: date("2026-12-07"), to: date("2026-12-13") };

  it("counts the English viewings of the week only", () => {
    const viewings = [
      { day: date("2026-12-06"), audioLanguage: "english" as const },
      { day: date("2026-12-07"), audioLanguage: "english" as const },
      { day: date("2026-12-08"), audioLanguage: "french" as const },
      { day: date("2026-12-09"), audioLanguage: "english" as const },
    ];

    expect(wholeEnglishEpisodes(viewings, [], span)).toBe(2);
  });

  it("counts a video as its minutes over 40, rounded down to whole episodes", () => {
    const videos = [
      { day: date("2026-12-08"), durationSeconds: FORTY_MINUTES },
      { day: date("2026-12-09"), durationSeconds: FORTY_MINUTES / 2 },
      { day: date("2026-12-14"), durationSeconds: FORTY_MINUTES * 3 },
    ];
    const viewings = [
      { day: date("2026-12-07"), audioLanguage: "english" as const },
    ];

    expect(wholeEnglishEpisodes(viewings, videos, span)).toBe(2);
    expect(
      wholeEnglishEpisodes(
        viewings,
        [...videos, { day: date("2026-12-10"), durationSeconds: 1200 }],
        span,
      ),
    ).toBe(3);
  });
});

describe("the pages read", () => {
  it("adds the pages read on the days of the week", () => {
    const books = [
      [
        { day: date("2026-12-01"), page: 40 },
        { day: date("2026-12-07"), page: 60 },
        { day: date("2026-12-09"), page: 75 },
      ],
      [{ day: date("2026-12-10"), page: 12 }],
    ];

    expect(
      pagesReadIn(books, { from: date("2026-12-07"), to: date("2026-12-13") }),
    ).toBe(47);
    expect(
      pagesReadIn(books, { from: date("2026-12-07"), to: date("2026-12-08") }),
    ).toBe(20);
  });
});

describe("the alcohol-free days and the drinks", () => {
  it("counts the logged alcohol-free days and the drinks through the given day", () => {
    const days = [
      dayWithBeers("2026-12-06", 3),
      dayWithWater("2026-12-07"),
      dayWithBeers("2026-12-08", 2),
      emptyDayLog(date("2026-12-09")),
      dayWithWater("2026-12-10"),
      dayWithBeers("2026-12-11", 1),
    ];
    const result = weeklyTargets(input({ days, through: date("2026-12-10") }));

    expect(
      result.targets.find((target) => target.key === "alcoholFreeDays")?.amount,
    ).toBe(2);
    expect(result.drinks.count).toBe(2);
  });
});

describe("the running kilometres", () => {
  const activities = [
    testActivity(1, date("2026-12-06"), { distanceM: 9000 }),
    testActivity(2, date("2026-12-08"), { distanceM: 5240 }),
    testActivity(3, date("2026-12-10"), { distanceM: 7210 }),
    testActivity(4, date("2026-12-10"), {
      distanceM: 30000,
      typeKey: "cycling",
    }),
  ];

  it("is a target only when its goal is above 0", () => {
    expect(targetOf({ activities }, "running")).toBeUndefined();
    expect(
      targetOf(
        { activities, goals: { ...EMPTY_GOALS, weeklyRunningKm: 0 } },
        "running",
      ),
    ).toBeUndefined();
  });

  it("comes last, with the kilometres run in the week to one decimal", () => {
    const result = weeklyTargets(
      input({ activities, goals: { ...EMPTY_GOALS, weeklyRunningKm: 20 } }),
    );

    expect(result.targets.at(-1)).toEqual({
      key: "running",
      amount: 12.5,
      target: 20,
    });
  });
});
