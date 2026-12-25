import { describe, expect, it } from "vitest";
import { testSleep } from "../../../test/garmin-records.js";
import { outingDay, soberDay } from "../../../test/score-days.js";
import {
  ROMAIN,
  SARAH,
  THOMAS,
  socialOuting,
} from "../../../test/social-outings.js";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import {
  NO_LEARNING,
  type ScoreSources,
  evolutionScore,
} from "../score/evolution-score.js";
import { type SocialSources, socialOverview } from "./social-overview.js";
import type { SocialOuting } from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);
const MONDAY = unsafeCalendarDate(2026, 12, 21);

function daysAgo(days: number): CalendarDate {
  return addDays(FRIDAY, -days);
}

function scoreOf(days: readonly DayLog[]) {
  const sources: ScoreSources = {
    days,
    weights: [],
    sleeps: [],
    activities: [],
    gymDays: [],
    homeOccurrences: [],
    learning: NO_LEARNING,
    goals: EMPTY_GOALS,
  };
  return {
    current: evolutionScore(sources, FRIDAY),
    earlier: evolutionScore(sources, daysAgo(30)),
    history: [],
  };
}

function sourcesOf(
  outings: readonly SocialOuting[],
  firstLoggedDay: CalendarDate | null,
  countedFrom: CalendarDate | null = null,
): SocialSources {
  const days = outings.map((outing) => outingDay(outing.date));
  return {
    date: FRIDAY,
    weeklyGoal: null,
    countedFrom,
    firstLoggedDay,
    outings,
    days: [...days, soberDay(daysAgo(40))],
    nights: [testSleep(daysAgo(39), { score: 70 })],
    score: scoreOf(days),
  };
}

const FILLED = [
  socialOuting(daysAgo(60), { people: [THOMAS] }),
  socialOuting(daysAgo(20), { people: [THOMAS], start: "20:00", end: "23:00" }),
  socialOuting(addDays(MONDAY, -2), {
    people: [ROMAIN, SARAH],
    start: "21:00",
    end: "01:30",
  }),
  socialOuting(MONDAY, { people: [ROMAIN], start: "01:00", end: "03:00" }),
  socialOuting(FRIDAY, { people: [SARAH], start: "19:30" }),
];

describe("socialOverview", () => {
  it("is empty for a data set without any outing, person or log", () => {
    const overview = socialOverview(sourcesOf([], null));

    expect(overview.weeklyGoal).toBe(2);
    expect(overview.outings).toMatchObject({
      thisWeek: 0,
      weeksAtGoalInARow: 0,
      matrix: { from: FRIDAY, days: [] },
      weeklyAverage: { average: null, weeks: 0 },
      busiestWeekday: null,
      latest: [],
    });
    expect(overview.outings.weeks).toHaveLength(1);
    expect(overview.people).toMatchObject({
      seen: [],
      newCount: 0,
      quiet: [],
      averageGroup: null,
    });
    expect(overview.evenings.averages.homeMinute).toBeNull();
    expect(overview.evenings.ranges.timed).toEqual([]);
    expect(overview.evenings.longest.longest).toBeNull();
    expect(overview.score.points).toBe(0);
    expect(overview.score.weeksAtGoal).toEqual({ atGoal: 0, weeks: 0 });
  });

  it("reads one data set only: a filled one never leaks into an empty one", () => {
    const filled = socialOverview(sourcesOf(FILLED, daysAgo(60)));
    const empty = socialOverview(sourcesOf([], null));
    const filledAgain = socialOverview(sourcesOf(FILLED, daysAgo(60)));

    expect(filled.people.seen.length).toBeGreaterThan(0);
    expect(empty.people.seen).toEqual([]);
    expect(empty.outings.latest).toEqual([]);
    expect(filledAgain).toEqual(filled);
  });

  it("figures out every tab of a data set", () => {
    const overview = socialOverview(sourcesOf(FILLED, daysAgo(60)));

    expect(overview.outings.thisWeek).toBe(2);
    expect(overview.outings.weeksAtGoalInARow).toBe(1);
    expect(overview.outings.latest.map(({ date }) => date)).toEqual([
      FRIDAY,
      MONDAY,
      addDays(MONDAY, -2),
      daysAgo(20),
      daysAgo(60),
    ]);
    expect(
      overview.people.seen.map(({ person, outings }) => [person.name, outings]),
    ).toEqual([
      ["Sarah", 2],
      ["Romain", 2],
      ["Thomas", 1],
    ]);
    expect(overview.people.newCount).toBe(2);
    expect(overview.evenings.averages.withoutEnd).toBe(1);
    expect(overview.evenings.averages.latestReturn).toEqual({
      date: MONDAY,
      minute: 27 * 60,
    });
    expect(overview.evenings.ranges.timed.map(({ span }) => span)).toEqual([
      { from: 25 * 60, to: 27 * 60 },
      { from: 21 * 60, to: 25 * 60 + 30 },
      { from: 20 * 60, to: 23 * 60 },
    ]);
  });

  it("counts from the tracking start, but reads the whole history for first and quiet people", () => {
    const start = daysAgo(10);
    const overview = socialOverview(sourcesOf(FILLED, daysAgo(60), start));

    expect(formatCalendarDate(overview.outings.matrix.from)).toBe(
      formatCalendarDate(start),
    );
    expect(overview.outings.matrix.days.map(({ date }) => date)).toEqual([
      addDays(MONDAY, -2),
      MONDAY,
      FRIDAY,
    ]);
    expect(overview.people.seen.map(({ person }) => person.name)).toEqual([
      "Sarah",
      "Romain",
    ]);
    expect(overview.people.quiet.map(({ person }) => person.name)).toEqual([
      "Thomas",
    ]);
    expect(overview.people.newCount).toBe(2);
  });

  it("uses the weekly goal of the user", () => {
    const overview = socialOverview({
      ...sourcesOf(FILLED, daysAgo(60)),
      weeklyGoal: 3,
    });

    expect(overview.weeklyGoal).toBe(3);
    expect(overview.outings.weeksAtGoalInARow).toBe(0);
  });
});
