import { describe, expect, it } from "vitest";
import {
  LOG_DAY_MINUTE_MAX,
  type SocialResponse,
  socialQuerySchema,
  socialResponseSchema,
} from "./social.js";

const ROMAIN = { id: 1, name: "Romain" };
const SARAH = { id: 2, name: "Sarah" };

const EMPTY_GROUP = { count: 0, average: null };

const EMPTY_SOCIAL: SocialResponse = {
  date: "2026-12-25",
  weeklyGoal: 2,
  outings: {
    thisWeek: 0,
    weeksAtGoalInARow: 0,
    matrix: { from: "2026-12-25", days: [] },
    month: {
      month: "2026-12-01",
      days: 25,
      count: 0,
      earlierMonth: "2026-11-01",
      earlierDays: 25,
      earlierCount: null,
    },
    weeklyAverage: { average: null, weeks: 0 },
    busiestWeekday: null,
    weeks: [
      { week: "2026-W52", monday: "2026-12-21", count: 0, current: true },
    ],
    latest: [],
  },
  people: {
    from: "2026-11-26",
    to: "2026-12-25",
    seen: [],
    newCount: 0,
    quiet: [],
    averageGroup: null,
  },
  evenings: {
    from: "2026-11-26",
    to: "2026-12-25",
    averageHome: null,
    averageMinutes: null,
    latestReturn: null,
    withoutEnd: 0,
    ranges: {
      from: "2026-12-05",
      to: "2026-12-25",
      outings: [],
      withoutEnd: 0,
    },
    durations: [],
    weekdays: { period: null, counts: [0, 0, 0, 0, 0, 0, 0] },
    longest: {
      from: "2026-09-27",
      to: "2026-12-25",
      evening: null,
      withoutEnd: 0,
    },
    sleepAfter: {
      from: "2026-09-27",
      to: "2026-12-25",
      afterOuting: EMPTY_GROUP,
      otherNights: EMPTY_GROUP,
      difference: null,
      enough: false,
    },
    drinks: {
      from: "2026-09-27",
      to: "2026-12-25",
      outingDays: EMPTY_GROUP,
      otherDays: EMPTY_GROUP,
      difference: null,
    },
  },
  score: {
    points: 0,
    maximum: 300,
    change: 0,
    total: 0,
    totalMaximum: 1000,
    share: null,
    weeks: [],
    weeksAtGoal: { atGoal: 0, weeks: 0 },
  },
};

const FILLED: SocialResponse = {
  ...EMPTY_SOCIAL,
  outings: {
    ...EMPTY_SOCIAL.outings,
    thisWeek: 2,
    weeksAtGoalInARow: 3,
    matrix: {
      from: "2026-01-01",
      days: [{ date: "2026-12-21", count: 2, descriptions: ["Lunch", "Bar"] }],
    },
    weeklyAverage: { average: 1.75, weeks: 12 },
    busiestWeekday: { weekday: 6, outings: 9, share: 0.4 },
    latest: [
      {
        date: "2026-12-21",
        description: "Bar",
        start: 1500,
        end: 1620,
        people: [ROMAIN, SARAH],
      },
      {
        date: "2026-12-21",
        description: "Lunch",
        start: null,
        end: null,
        people: [],
      },
    ],
  },
  people: {
    ...EMPTY_SOCIAL.people,
    seen: [{ person: ROMAIN, outings: 3, lastSeen: "2026-12-21" }],
    newCount: 1,
    quiet: [
      { person: SARAH, outings: 4, lastSeen: "2026-11-20", daysSince: 35 },
    ],
    averageGroup: 1.5,
  },
  evenings: {
    ...EMPTY_SOCIAL.evenings,
    averageHome: 50,
    averageMinutes: 245.5,
    latestReturn: { date: "2026-12-21", minute: 1620 },
    withoutEnd: 1,
    ranges: {
      from: "2026-12-05",
      to: "2026-12-25",
      outings: [
        { date: "2026-12-21", description: "Bar", start: 1500, end: 1620 },
      ],
      withoutEnd: 1,
    },
    durations: [{ date: "2026-12-21", minutes: 120 }],
    weekdays: {
      period: { from: "2026-09-28", to: "2026-12-20" },
      counts: [1, 0, 0, 2, 5, 9, 3],
    },
    sleepAfter: {
      ...EMPTY_SOCIAL.evenings.sleepAfter,
      afterOuting: { count: 6, average: 64.5 },
      otherNights: { count: 40, average: 76 },
      difference: -11.5,
      enough: true,
    },
  },
  score: {
    ...EMPTY_SOCIAL.score,
    points: 214,
    change: -18,
    total: 640,
    share: 0.334375,
    weeks: [
      {
        week: "2026-W52",
        date: "2026-12-25",
        points: 214,
        reachedGoal: true,
        current: true,
      },
    ],
    weeksAtGoal: { atGoal: 6, weeks: 12 },
  },
};

describe("socialQuerySchema", () => {
  it("takes an optional date and nothing else", () => {
    expect(socialQuerySchema.parse({})).toEqual({});
    expect(socialQuerySchema.parse({ date: "2026-12-25" })).toEqual({
      date: "2026-12-25",
    });
    expect(socialQuerySchema.safeParse({ date: "25/12/2026" }).success).toBe(
      false,
    );
    expect(socialQuerySchema.safeParse({ weeks: "12" }).success).toBe(false);
  });
});

describe("socialResponseSchema", () => {
  it("describes the answer of a user without any outing", () => {
    expect(socialResponseSchema.parse(EMPTY_SOCIAL)).toEqual(EMPTY_SOCIAL);
  });

  it("describes the answer of a user with outings, people and scores", () => {
    expect(socialResponseSchema.parse(FILLED)).toEqual(FILLED);
  });

  it("refuses an unknown field", () => {
    expect(
      socialResponseSchema.safeParse({ ...EMPTY_SOCIAL, colors: [] }).success,
    ).toBe(false);
    expect(
      socialResponseSchema.safeParse({
        ...FILLED,
        people: {
          ...FILLED.people,
          seen: [
            {
              person: { ...ROMAIN, color: "#ff0000" },
              outings: 3,
              lastSeen: "2026-12-21",
            },
          ],
        },
      }).success,
    ).toBe(false);
  });

  it("keeps seven weekdays, a goal of 1 to 14 and minutes within three days", () => {
    const withWeekdays = (counts: number[]) => ({
      ...FILLED,
      evenings: {
        ...FILLED.evenings,
        weekdays: { ...FILLED.evenings.weekdays, counts },
      },
    });

    expect(socialResponseSchema.safeParse(withWeekdays([1, 2])).success).toBe(
      false,
    );
    expect(
      socialResponseSchema.safeParse({ ...FILLED, weeklyGoal: 0 }).success,
    ).toBe(false);
    expect(
      socialResponseSchema.safeParse({ ...FILLED, weeklyGoal: 15 }).success,
    ).toBe(false);
    expect(
      socialResponseSchema.safeParse({
        ...FILLED,
        evenings: {
          ...FILLED.evenings,
          latestReturn: { date: "2026-12-21", minute: LOG_DAY_MINUTE_MAX + 1 },
        },
      }).success,
    ).toBe(false);
    expect(
      socialResponseSchema.safeParse({
        ...FILLED,
        evenings: { ...FILLED.evenings, averageHome: 1440 },
      }).success,
    ).toBe(false);
  });

  it("refuses a quiet person seen once or seen in the last 14 days", () => {
    const withQuiet = (outings: number, daysSince: number) => ({
      ...FILLED,
      people: {
        ...FILLED.people,
        quiet: [{ person: SARAH, outings, lastSeen: "2026-11-20", daysSince }],
      },
    });

    expect(socialResponseSchema.safeParse(withQuiet(1, 35)).success).toBe(
      false,
    );
    expect(socialResponseSchema.safeParse(withQuiet(2, 13)).success).toBe(
      false,
    );
    expect(socialResponseSchema.safeParse(withQuiet(2, 14)).success).toBe(true);
  });

  it("needs at least the current week and a share between 0 and 1", () => {
    expect(
      socialResponseSchema.safeParse({
        ...FILLED,
        outings: { ...FILLED.outings, weeks: [] },
      }).success,
    ).toBe(false);
    expect(
      socialResponseSchema.safeParse({
        ...FILLED,
        score: { ...FILLED.score, share: 1.2 },
      }).success,
    ).toBe(false);
  });
});
