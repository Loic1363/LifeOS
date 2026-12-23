import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  EMPTY_GOALS,
  type GoalsDraft,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_ENGLISH_HOURS_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
  createGoals,
} from "./goals.js";

function draft(overrides: Partial<GoalsDraft> = {}): GoalsDraft {
  return {
    weeklyDrinkLimit: null,
    weeklyAlcoholFreeDays: null,
    weeklyRunningKm: null,
    weeklyEnglishEpisodes: null,
    weeklyEnglishHours: null,
    weeklyPagesRead: null,
    weeklyNewSenses: null,
    weeklyOutings: null,
    weeklyGymSessions: null,
    nightlySleepMinutes: null,
    bedtime: null,
    planStartDate: null,
    planStartWeightKg: null,
    targetWeightKg: null,
    targetWeightDate: null,
    weeklyWeightChangeKg: null,
    ...overrides,
  };
}

function paths(result: ReturnType<typeof createGoals>) {
  return result.ok ? [] : result.issues.map((issue) => [...issue.path]);
}

describe("the weekly target of gym sessions", () => {
  it("defaults to 3 sessions", () => {
    expect(WEEKLY_GYM_SESSIONS_DEFAULT).toBe(3);
  });

  it("goes from 1 to 7 sessions, in whole numbers", () => {
    expect(createGoals(draft({ weeklyGymSessions: 1 })).ok).toBe(true);
    expect(createGoals(draft({ weeklyGymSessions: 7 })).ok).toBe(true);
    for (const sessions of [0, 8, 2.5]) {
      expect(
        paths(createGoals(draft({ weeklyGymSessions: sessions }))),
      ).toEqual([["weeklyGymSessions"]]);
    }
  });
});

describe("the sleep goals", () => {
  it("take a nightly sleep from 4 to 12 hours, in quarters of an hour", () => {
    expect(createGoals(draft({ nightlySleepMinutes: 240 })).ok).toBe(true);
    expect(createGoals(draft({ nightlySleepMinutes: 720 })).ok).toBe(true);
    expect(createGoals(draft({ nightlySleepMinutes: 465 })).ok).toBe(true);
    for (const minutes of [225, 735, 470, 480.5]) {
      expect(
        paths(createGoals(draft({ nightlySleepMinutes: minutes }))),
      ).toEqual([["nightlySleepMinutes"]]);
    }
  });

  it("keep a bedtime as its minute of the day", () => {
    const result = createGoals(draft({ bedtime: "23:30" }));

    expect(result.ok && result.value.bedtimeMinute).toBe(1410);
    expect(createGoals(draft({ bedtime: "00:15" }))).toMatchObject({
      value: { bedtimeMinute: 15 },
    });
  });

  it("refuse a bedtime that is not a time of day", () => {
    for (const bedtime of ["24:00", "23:60", "11 pm", ""]) {
      expect(paths(createGoals(draft({ bedtime })))).toEqual([["bedtime"]]);
    }
  });
});

describe("createGoals", () => {
  it("accepts goals that are entirely empty", () => {
    expect(createGoals(draft())).toEqual({ ok: true, value: EMPTY_GOALS });
  });

  it("accepts every goal set together", () => {
    expect(
      createGoals(
        draft({
          weeklyDrinkLimit: 7,
          weeklyAlcoholFreeDays: 5,
          weeklyRunningKm: 25.5,
          weeklyEnglishEpisodes: 4,
          weeklyEnglishHours: 6.5,
          weeklyPagesRead: 150,
          weeklyNewSenses: 20,
          weeklyOutings: 3,
          weeklyGymSessions: 4,
          nightlySleepMinutes: 450,
          bedtime: "00:30",
          planStartDate: "2026-09-01",
          planStartWeightKg: 101,
          targetWeightKg: 78.5,
          targetWeightDate: "2027-03-31",
          weeklyWeightChangeKg: -0.35,
        }),
      ),
    ).toEqual({
      ok: true,
      value: {
        weeklyDrinkLimit: 7,
        weeklyAlcoholFreeDays: 5,
        weeklyRunningKm: 25.5,
        weeklyEnglishEpisodes: 4,
        weeklyEnglishHours: 6.5,
        weeklyPagesRead: 150,
        weeklyNewSenses: 20,
        weeklyOutings: 3,
        weeklyGymSessions: 4,
        nightlySleepMinutes: 450,
        bedtimeMinute: 30,
        planStartDate: unsafeCalendarDate(2026, 9, 1),
        planStartWeightKg: 101,
        targetWeightKg: 78.5,
        targetWeightDate: unsafeCalendarDate(2027, 3, 31),
        weeklyWeightChangeKg: -0.35,
      },
    });
  });
});

describe("the weekly drink limit", () => {
  it("defaults to 7 drinks when a value is suggested", () => {
    expect(WEEKLY_DRINK_LIMIT_DEFAULT).toBe(7);
  });

  it.each([0, 1, 7, 50])("accepts %f drinks", (drinks) => {
    expect(createGoals(draft({ weeklyDrinkLimit: drinks })).ok).toBe(true);
  });

  it.each([-1, 51, 6.5])("refuses %f drinks", (drinks) => {
    expect(paths(createGoals(draft({ weeklyDrinkLimit: drinks })))).toEqual([
      ["weeklyDrinkLimit"],
    ]);
  });
});

describe("the weekly alcohol-free days", () => {
  it("defaults to 5 days when a value is suggested", () => {
    expect(WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT).toBe(5);
  });

  it.each([0, 5, 7])("accepts %f days", (days) => {
    expect(createGoals(draft({ weeklyAlcoholFreeDays: days })).ok).toBe(true);
  });

  it.each([-1, 8, 4.5])("refuses %f days", (days) => {
    expect(paths(createGoals(draft({ weeklyAlcoholFreeDays: days })))).toEqual([
      ["weeklyAlcoholFreeDays"],
    ]);
  });
});

describe("the weekly targets of learning and social", () => {
  it("default to 5 episodes, 100 pages, 30 senses and 2 outings", () => {
    expect(WEEKLY_ENGLISH_EPISODES_DEFAULT).toBe(5);
    expect(WEEKLY_PAGES_READ_DEFAULT).toBe(100);
    expect(WEEKLY_NEW_SENSES_DEFAULT).toBe(30);
    expect(WEEKLY_OUTINGS_DEFAULT).toBe(2);
  });

  it.each([
    ["weeklyEnglishEpisodes", 50],
    ["weeklyPagesRead", 2000],
    ["weeklyNewSenses", 500],
    ["weeklyOutings", 14],
  ] as const)("accept %s from 1 to %d, in whole numbers", (field, maximum) => {
    expect(createGoals(draft({ [field]: 1 })).ok).toBe(true);
    expect(createGoals(draft({ [field]: maximum })).ok).toBe(true);
    expect(paths(createGoals(draft({ [field]: 0 })))).toEqual([[field]]);
    expect(paths(createGoals(draft({ [field]: maximum + 1 })))).toEqual([
      [field],
    ]);
    expect(paths(createGoals(draft({ [field]: 1.5 })))).toEqual([[field]]);
  });

  it("default to 5 hours of English a week", () => {
    expect(WEEKLY_ENGLISH_HOURS_DEFAULT).toBe(5);
  });

  it("accept the English time from half an hour to 100 hours, to the tenth of an hour", () => {
    for (const hours of [0.5, 5, 7.5, 12.3, 100]) {
      expect(createGoals(draft({ weeklyEnglishHours: hours }))).toMatchObject({
        ok: true,
        value: { weeklyEnglishHours: hours },
      });
    }
    for (const hours of [0, 0.4, 100.1, 5.25]) {
      expect(paths(createGoals(draft({ weeklyEnglishHours: hours })))).toEqual([
        ["weeklyEnglishHours"],
      ]);
    }
  });
});

describe("the weight target", () => {
  it.each([20, 78.5, 300])("accepts %f kg", (weight) => {
    expect(createGoals(draft({ targetWeightKg: weight })).ok).toBe(true);
  });

  it.each([19.99, 300.01, 78.555])("refuses %f kg", (weight) => {
    expect(paths(createGoals(draft({ targetWeightKg: weight })))).toEqual([
      ["targetWeightKg"],
    ]);
  });

  it("accepts a target date in the future", () => {
    expect(createGoals(draft({ targetWeightDate: "2099-12-31" })).ok).toBe(
      true,
    );
  });

  it("refuses a target date that does not exist", () => {
    expect(
      paths(createGoals(draft({ targetWeightDate: "2027-02-30" }))),
    ).toEqual([["targetWeightDate"]]);
  });
});

describe("the weekly running distance", () => {
  it.each([0, 0.1, 25.5, 300])("accepts %f km", (distance) => {
    expect(createGoals(draft({ weeklyRunningKm: distance })).ok).toBe(true);
  });

  it.each([-0.1, 300.1, 12.25])("refuses %f km", (distance) => {
    expect(paths(createGoals(draft({ weeklyRunningKm: distance })))).toEqual([
      ["weeklyRunningKm"],
    ]);
  });
});

describe("the weight plan", () => {
  it.each([20, 101, 300])("accepts a start weight of %f kg", (weight) => {
    expect(createGoals(draft({ planStartWeightKg: weight })).ok).toBe(true);
  });

  it.each([19.99, 300.01, 101.555])(
    "refuses a start weight of %f kg",
    (weight) => {
      expect(paths(createGoals(draft({ planStartWeightKg: weight })))).toEqual([
        ["planStartWeightKg"],
      ]);
    },
  );

  it("refuses a start date that does not exist", () => {
    expect(paths(createGoals(draft({ planStartDate: "2026-02-30" })))).toEqual([
      ["planStartDate"],
    ]);
  });

  it("accepts a target date after the start date", () => {
    expect(
      createGoals(
        draft({ planStartDate: "2026-09-01", targetWeightDate: "2026-09-02" }),
      ).ok,
    ).toBe(true);
  });

  it.each(["2026-09-01", "2026-08-31"])(
    "refuses a target date of %s for a plan starting on 2026-09-01",
    (targetWeightDate) => {
      const result = createGoals(
        draft({ planStartDate: "2026-09-01", targetWeightDate }),
      );

      expect(result).toEqual({
        ok: false,
        issues: [
          {
            path: ["targetWeightDate"],
            message: "must be after planStartDate",
          },
        ],
      });
    },
  );

  it("accepts either date alone", () => {
    expect(createGoals(draft({ planStartDate: "2026-09-01" })).ok).toBe(true);
    expect(createGoals(draft({ targetWeightDate: "2020-01-01" })).ok).toBe(
      true,
    );
  });
});

describe("the weekly weight change target", () => {
  it.each([-5, -0.35, 0, 0.5, 5])("accepts %f kg per week", (change) => {
    expect(createGoals(draft({ weeklyWeightChangeKg: change })).ok).toBe(true);
  });

  it.each([-5.01, 5.01, 0.355])("refuses %f kg per week", (change) => {
    expect(paths(createGoals(draft({ weeklyWeightChangeKg: change })))).toEqual(
      [["weeklyWeightChangeKg"]],
    );
  });
});

describe("reporting broken goals", () => {
  it("reports every field at once", () => {
    expect(
      paths(
        createGoals(
          draft({
            weeklyDrinkLimit: 51,
            weeklyAlcoholFreeDays: 8,
            weeklyRunningKm: 301,
            weeklyEnglishEpisodes: 0,
            weeklyEnglishHours: 100.5,
            weeklyPagesRead: 2001,
            weeklyNewSenses: 0.5,
            weeklyOutings: 15,
            weeklyGymSessions: 8,
            planStartDate: "yesterday",
            planStartWeightKg: 5,
            targetWeightKg: 10,
            targetWeightDate: "not a date",
            weeklyWeightChangeKg: 9,
          }),
        ),
      ),
    ).toEqual([
      ["weeklyDrinkLimit"],
      ["weeklyAlcoholFreeDays"],
      ["weeklyRunningKm"],
      ["weeklyEnglishEpisodes"],
      ["weeklyEnglishHours"],
      ["weeklyPagesRead"],
      ["weeklyNewSenses"],
      ["weeklyOutings"],
      ["weeklyGymSessions"],
      ["planStartDate"],
      ["planStartWeightKg"],
      ["targetWeightKg"],
      ["targetWeightDate"],
      ["weeklyWeightChangeKg"],
    ]);
  });
});
