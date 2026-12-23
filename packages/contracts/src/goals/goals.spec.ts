import { describe, expect, it } from "vitest";
import { apiErrorResponseSchema } from "../common/error.js";
import { streakResponseSchema } from "../day/streak.js";
import {
  weekProgressQuerySchema,
  weekProgressResponseSchema,
  weekRangeQuerySchema,
} from "../week/week-progress.js";
import { goalsSchema } from "./goals.js";

function issuePaths(value: unknown): readonly string[] {
  const result = goalsSchema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

describe("goalsSchema", () => {
  it("turns an empty body into goals where nothing is set", () => {
    expect(goalsSchema.parse({})).toEqual({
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
    });
  });

  it("accepts every goal set together", () => {
    const goals = {
      weeklyDrinkLimit: 7,
      weeklyAlcoholFreeDays: 5,
      weeklyRunningKm: 25.5,
      weeklyEnglishEpisodes: 5,
      weeklyEnglishHours: 4.5,
      weeklyPagesRead: 100,
      weeklyNewSenses: 30,
      weeklyOutings: 2,
      weeklyGymSessions: 3,
      nightlySleepMinutes: 480,
      bedtime: "23:30",
      planStartDate: "2026-09-01",
      planStartWeightKg: 101,
      targetWeightKg: 78.5,
      targetWeightDate: "2027-03-31",
      weeklyWeightChangeKg: -0.35,
    };

    expect(goalsSchema.parse(goals)).toEqual(goals);
  });

  it("accepts a response of its own as an input again", () => {
    const parsed = goalsSchema.parse({ weeklyDrinkLimit: 7 });

    expect(goalsSchema.parse(parsed)).toEqual(parsed);
  });

  it.each([
    ["weeklyEnglishEpisodes", 50],
    ["weeklyPagesRead", 2000],
    ["weeklyNewSenses", 500],
    ["weeklyOutings", 14],
    ["weeklyGymSessions", 7],
  ])("accepts %s from 1 to %d, in whole numbers", (field, maximum) => {
    expect(goalsSchema.safeParse({ [field]: 1 }).success).toBe(true);
    expect(goalsSchema.safeParse({ [field]: maximum }).success).toBe(true);
    expect(goalsSchema.safeParse({ [field]: null }).success).toBe(true);
    expect(issuePaths({ [field]: 0 })).toEqual([field]);
    expect(issuePaths({ [field]: maximum + 1 })).toEqual([field]);
    expect(issuePaths({ [field]: 1.5 })).toEqual([field]);
  });

  it("accepts the weekly English time from half an hour to 100 hours, to the tenth of an hour", () => {
    expect(
      goalsSchema.parse({ weeklyEnglishHours: 0.5 }).weeklyEnglishHours,
    ).toBe(0.5);
    expect(
      goalsSchema.parse({ weeklyEnglishHours: 100 }).weeklyEnglishHours,
    ).toBe(100);
    expect(
      goalsSchema.parse({ weeklyEnglishHours: 7.5 }).weeklyEnglishHours,
    ).toBe(7.5);
    expect(issuePaths({ weeklyEnglishHours: 0.4 })).toEqual([
      "weeklyEnglishHours",
    ]);
    expect(issuePaths({ weeklyEnglishHours: 100.1 })).toEqual([
      "weeklyEnglishHours",
    ]);
    expect(issuePaths({ weeklyEnglishHours: 5.25 })).toEqual([
      "weeklyEnglishHours",
    ]);
  });

  it("accepts a nightly sleep from 4 to 12 hours, in quarters of an hour", () => {
    expect(
      goalsSchema.parse({ nightlySleepMinutes: 240 }).nightlySleepMinutes,
    ).toBe(240);
    expect(
      goalsSchema.parse({ nightlySleepMinutes: 720 }).nightlySleepMinutes,
    ).toBe(720);
    expect(
      goalsSchema.parse({ nightlySleepMinutes: 465 }).nightlySleepMinutes,
    ).toBe(465);
    expect(issuePaths({ nightlySleepMinutes: 225 })).toEqual([
      "nightlySleepMinutes",
    ]);
    expect(issuePaths({ nightlySleepMinutes: 735 })).toEqual([
      "nightlySleepMinutes",
    ]);
    expect(issuePaths({ nightlySleepMinutes: 470 })).toEqual([
      "nightlySleepMinutes",
    ]);
  });

  it("accepts a bedtime as a time of day and refuses any other text", () => {
    expect(goalsSchema.parse({ bedtime: "00:00" }).bedtime).toBe("00:00");
    expect(goalsSchema.parse({ bedtime: "23:59" }).bedtime).toBe("23:59");
    expect(issuePaths({ bedtime: "24:00" })).toEqual(["bedtime"]);
    expect(issuePaths({ bedtime: "11 pm" })).toEqual(["bedtime"]);
    expect(issuePaths({ bedtime: 1380 })).toEqual(["bedtime"]);
  });

  it("accepts the bounds of the weekly drink limit, in whole drinks", () => {
    expect(goalsSchema.parse({ weeklyDrinkLimit: 0 }).weeklyDrinkLimit).toBe(0);
    expect(goalsSchema.parse({ weeklyDrinkLimit: 50 }).weeklyDrinkLimit).toBe(
      50,
    );
    expect(issuePaths({ weeklyDrinkLimit: -1 })).toEqual(["weeklyDrinkLimit"]);
    expect(issuePaths({ weeklyDrinkLimit: 51 })).toEqual(["weeklyDrinkLimit"]);
    expect(issuePaths({ weeklyDrinkLimit: 6.5 })).toEqual(["weeklyDrinkLimit"]);
  });

  it("accepts the bounds of the weekly alcohol-free days, in whole days", () => {
    expect(
      goalsSchema.parse({ weeklyAlcoholFreeDays: 0 }).weeklyAlcoholFreeDays,
    ).toBe(0);
    expect(
      goalsSchema.parse({ weeklyAlcoholFreeDays: 7 }).weeklyAlcoholFreeDays,
    ).toBe(7);
    expect(issuePaths({ weeklyAlcoholFreeDays: -1 })).toEqual([
      "weeklyAlcoholFreeDays",
    ]);
    expect(issuePaths({ weeklyAlcoholFreeDays: 8 })).toEqual([
      "weeklyAlcoholFreeDays",
    ]);
    expect(issuePaths({ weeklyAlcoholFreeDays: 4.5 })).toEqual([
      "weeklyAlcoholFreeDays",
    ]);
  });

  it("refuses the units limit it used to hold", () => {
    expect(goalsSchema.safeParse({ weeklyAlcoholUnits: 14 }).success).toBe(
      false,
    );
  });

  it("accepts the bounds of the weekly running distance", () => {
    expect(goalsSchema.parse({ weeklyRunningKm: 0 }).weeklyRunningKm).toBe(0);
    expect(goalsSchema.parse({ weeklyRunningKm: 300 }).weeklyRunningKm).toBe(
      300,
    );
    expect(issuePaths({ weeklyRunningKm: -0.1 })).toEqual(["weeklyRunningKm"]);
    expect(issuePaths({ weeklyRunningKm: 300.1 })).toEqual(["weeklyRunningKm"]);
    expect(issuePaths({ weeklyRunningKm: 12.25 })).toEqual(["weeklyRunningKm"]);
  });

  it("accepts the bounds of the plan start weight", () => {
    expect(goalsSchema.parse({ planStartWeightKg: 20 }).planStartWeightKg).toBe(
      20,
    );
    expect(
      goalsSchema.parse({ planStartWeightKg: 300 }).planStartWeightKg,
    ).toBe(300);
    expect(issuePaths({ planStartWeightKg: 19.99 })).toEqual([
      "planStartWeightKg",
    ]);
    expect(issuePaths({ planStartWeightKg: 300.01 })).toEqual([
      "planStartWeightKg",
    ]);
  });

  it("accepts a plan start date and refuses a malformed one", () => {
    expect(
      goalsSchema.parse({ planStartDate: "2026-09-01" }).planStartDate,
    ).toBe("2026-09-01");
    expect(issuePaths({ planStartDate: "last month" })).toEqual([
      "planStartDate",
    ]);
  });

  it("accepts the bounds of the weight target", () => {
    expect(goalsSchema.parse({ targetWeightKg: 20 }).targetWeightKg).toBe(20);
    expect(goalsSchema.parse({ targetWeightKg: 300 }).targetWeightKg).toBe(300);
    expect(issuePaths({ targetWeightKg: 19.99 })).toEqual(["targetWeightKg"]);
    expect(issuePaths({ targetWeightKg: 300.01 })).toEqual(["targetWeightKg"]);
  });

  it("accepts the bounds of the weekly weight change", () => {
    expect(
      goalsSchema.parse({ weeklyWeightChangeKg: -5 }).weeklyWeightChangeKg,
    ).toBe(-5);
    expect(
      goalsSchema.parse({ weeklyWeightChangeKg: 5 }).weeklyWeightChangeKg,
    ).toBe(5);
    expect(issuePaths({ weeklyWeightChangeKg: -5.01 })).toEqual([
      "weeklyWeightChangeKg",
    ]);
    expect(issuePaths({ weeklyWeightChangeKg: 5.01 })).toEqual([
      "weeklyWeightChangeKg",
    ]);
  });

  it("accepts a target date in the future and refuses a malformed one", () => {
    expect(
      goalsSchema.parse({ targetWeightDate: "2099-12-31" }).targetWeightDate,
    ).toBe("2099-12-31");
    expect(issuePaths({ targetWeightDate: "next year" })).toEqual([
      "targetWeightDate",
    ]);
  });

  it("refuses a field it does not know, naming it in the message", () => {
    const result = goalsSchema.safeParse({ dailyAlcoholUnits: 2 });

    expect(result.success).toBe(false);
    expect(
      result.success ? [] : result.error.issues.map((issue) => issue.message),
    ).toEqual(['Unrecognized key: "dailyAlcoholUnits"']);
  });
});

describe("streakResponseSchema", () => {
  it("accepts two counts that are never negative", () => {
    expect(streakResponseSchema.parse({ current: 0, longest: 3 })).toEqual({
      current: 0,
      longest: 3,
    });
    expect(
      streakResponseSchema.safeParse({ current: -1, longest: 0 }).success,
    ).toBe(false);
  });
});

const WEEK_PROGRESS = {
  isoWeek: "2026-W46",
  from: "2026-11-09",
  to: "2026-11-15",
  loggedDays: 3,
  alcohol: {
    drinks: 4,
    limitDrinks: 7,
    overLimit: false,
    beerMl: 2000,
    unitsUsed: 8.580375,
    alcoholFreeDays: 1,
    alcoholFreeDaysTarget: 5,
    alcoholFreeWeeksInARow: 0,
  },
  weight: {
    startWeightKg: 83.2,
    endWeightKg: 81.9,
    changeKg: -1.3,
    targetChangeKg: -0.5,
    differenceKg: -0.8,
  },
  drinksEnergy: {
    kcal: 1760,
    bodyWeightKg: 0.2285714,
    alcoholicKcal: 1620.08,
    alcoholicBodyWeightKg: 0.2104,
    sugaryKcal: 139.92,
  },
  comparison: {
    from: "2026-11-09",
    to: "2026-11-12",
    days: 4,
    complete: false,
    current: {
      drinks: 4,
      beerMl: 2000,
      alcoholFreeDays: 1,
      alcoholUnits: 8.580375,
      alcoholicKcal: 1620.08,
      drinksKcal: 1760,
      weightChangeKg: -1.3,
      loggedDays: 3,
    },
    previous: {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-05",
      drinks: 5,
      beerMl: 2500,
      alcoholFreeDays: 2,
      alcoholUnits: 10,
      alcoholicKcal: 2000,
      drinksKcal: 2000,
      weightChangeKg: null,
      loggedDays: 4,
    },
    changes: {
      drinks: -1,
      alcoholUnits: -1.419625,
      alcoholUnitsFraction: -0.1419625,
      alcoholicKcal: -379.92,
      drinksKcal: -240,
      weightChangeKg: null,
      loggedDays: -1,
    },
  },
};

describe("weekProgressResponseSchema", () => {
  it("accepts a full week progress", () => {
    expect(weekProgressResponseSchema.parse(WEEK_PROGRESS)).toEqual(
      WEEK_PROGRESS,
    );
  });

  it("refuses more than seven logged days", () => {
    expect(
      weekProgressResponseSchema.safeParse({ ...WEEK_PROGRESS, loggedDays: 8 })
        .success,
    ).toBe(false);
  });

  it("refuses more than seven alcohol-free days", () => {
    expect(
      weekProgressResponseSchema.safeParse({
        ...WEEK_PROGRESS,
        alcohol: { ...WEEK_PROGRESS.alcohol, alcoholFreeDays: 8 },
      }).success,
    ).toBe(false);
  });

  it("refuses a comparison that covers no day", () => {
    expect(
      weekProgressResponseSchema.safeParse({
        ...WEEK_PROGRESS,
        comparison: { ...WEEK_PROGRESS.comparison, days: 0 },
      }).success,
    ).toBe(false);
  });
});

describe("the week queries", () => {
  it("take a range of two ISO weeks and refuse a calendar date", () => {
    expect(
      weekRangeQuerySchema.parse({ from: "2026-W35", to: "2026-W46" }),
    ).toEqual({ from: "2026-W35", to: "2026-W46" });
    expect(
      weekRangeQuerySchema.safeParse({ from: "2026-11-09", to: "2026-W46" })
        .success,
    ).toBe(false);
  });

  it("take an optional day to compare through", () => {
    expect(weekProgressQuerySchema.parse({})).toEqual({});
    expect(weekProgressQuerySchema.parse({ through: "2026-11-12" })).toEqual({
      through: "2026-11-12",
    });
    expect(
      weekProgressQuerySchema.safeParse({ through: "thursday" }).success,
    ).toBe(false);
  });
});

describe("apiErrorResponseSchema", () => {
  it("carries a code, a message and one issue per field", () => {
    const response = {
      error: {
        code: "validation_failed",
        message: "The request is invalid",
        issues: [{ path: "weightKg", message: "must be at most 300" }],
      },
    };

    expect(apiErrorResponseSchema.parse(response)).toEqual(response);
  });

  it("refuses a code it does not know", () => {
    expect(
      apiErrorResponseSchema.safeParse({
        error: { code: "teapot", message: "No", issues: [] },
      }).success,
    ).toBe(false);
  });
});
