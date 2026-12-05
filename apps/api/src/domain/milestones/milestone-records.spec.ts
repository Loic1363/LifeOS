import { describe, expect, it } from "vitest";
import { testSleep } from "../../../test/garmin-records.js";
import { BUILT_IN_ROWS } from "../../../test/gym-records.js";
import { outingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import { evolutionScore } from "../score/evolution-score.js";
import { wholeTotal } from "../score/whole-score.js";
import type { AchievementDefinition } from "./achievements/achievement.js";
import { type LifeHistory, scoreSourcesOf } from "./life-history.js";
import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
  lastEvaluatedWeek,
  lastFrozenDay,
  milestoneAdditions,
  totalXpIn,
  withAdditions,
} from "./milestone-records.js";

const TODAY = unsafeCalendarDate(2026, 11, 17);
const FIRST_DAY = addDays(TODAY, -10);

const NO_HISTORY: LifeHistory = {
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

const HISTORY: LifeHistory = {
  ...NO_HISTORY,
  days: calendarDateRange(FIRST_DAY, TODAY).map(soberDay),
  sleeps: calendarDateRange(FIRST_DAY, TODAY).map((date) =>
    testSleep(date, { score: 80 }),
  ),
};

const DAYS_LOGGED: AchievementDefinition = {
  id: "days-logged",
  family: "days-logged",
  category: "logging",
  name: "Days logged",
  description: "Days with something logged.",
  tiers: [
    { tier: "bronze", threshold: 3 },
    { tier: "silver", threshold: 500 },
  ],
  parameters: {},
};

const BIG_FIRST: AchievementDefinition = {
  ...DAYS_LOGGED,
  id: "third-day",
  tiers: [{ tier: "diamond", threshold: 3 }],
};

function texts(dates: readonly CalendarDate[]): readonly string[] {
  return dates.map(formatCalendarDate);
}

function advance(
  records: MilestoneRecords,
  history = HISTORY,
  catalogue: readonly AchievementDefinition[] = [DAYS_LOGGED],
  today = TODAY,
): MilestoneRecords {
  return milestoneAdditions(records, history, catalogue, today);
}

describe("milestoneAdditions, experience of the days", () => {
  it("backfills every complete day from the first data day, two days before today at the latest", () => {
    const { dailyXp } = advance(NO_MILESTONE_RECORDS);

    expect(texts(dailyXp.map((day) => day.date))).toEqual([
      "2026-11-07",
      "2026-11-08",
      "2026-11-09",
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
      "2026-11-13",
      "2026-11-14",
      "2026-11-15",
    ]);
  });

  it("gives each day the total of its evolution score divided by ten, rounded down", () => {
    const sources = scoreSourcesOf(HISTORY);
    const { dailyXp } = advance(NO_MILESTONE_RECORDS);

    expect(dailyXp.every((day) => day.xp > 0)).toBe(true);
    for (const day of dailyXp) {
      const total = wholeTotal(evolutionScore(sources, day.date));
      expect(day).toEqual({
        date: day.date,
        score: total,
        xp: Math.floor(total / 10),
      });
    }
  });

  it("stores a day once: a later run adds nothing, even after the day was edited", () => {
    const records = withAdditions(
      NO_MILESTONE_RECORDS,
      advance(NO_MILESTONE_RECORDS),
    );
    const edited: LifeHistory = {
      ...HISTORY,
      days: HISTORY.days.map((day) => outingDay(day.date, 3)),
    };

    expect(advance(records).dailyXp).toEqual([]);
    expect(advance(records, edited).dailyXp).toEqual([]);
  });

  it("continues from the last frozen day on a later day", () => {
    const records = withAdditions(
      NO_MILESTONE_RECORDS,
      advance(NO_MILESTONE_RECORDS),
    );

    const later = advance(records, HISTORY, [DAYS_LOGGED], addDays(TODAY, 2));

    expect(texts(later.dailyXp.map((day) => day.date))).toEqual([
      "2026-11-16",
      "2026-11-17",
    ]);
    expect(formatCalendarDate(lastFrozenDay(records) ?? TODAY)).toBe(
      "2026-11-15",
    );
  });

  it("adds nothing without any data", () => {
    expect(advance(NO_MILESTONE_RECORDS, NO_HISTORY)).toEqual(
      NO_MILESTONE_RECORDS,
    );
  });
});

describe("milestoneAdditions, achievements", () => {
  it("unlocks the tiers already met in the history with the date they were first met", () => {
    expect(advance(NO_MILESTONE_RECORDS).unlockedTiers).toEqual([
      {
        achievementId: "days-logged",
        tier: "bronze",
        unlockedOn: addDays(FIRST_DAY, 2),
        xp: 50,
      },
    ]);
  });

  it("gives a tier its experience once", () => {
    const records = withAdditions(
      NO_MILESTONE_RECORDS,
      advance(NO_MILESTONE_RECORDS),
    );

    expect(advance(records).unlockedTiers).toEqual([]);
    expect(advance(records, NO_HISTORY).unlockedTiers).toEqual([]);
  });

  it("unlocks a tier whose threshold was lowered in the catalogue at the next run", () => {
    const records = withAdditions(
      NO_MILESTONE_RECORDS,
      advance(NO_MILESTONE_RECORDS),
    );
    const lowered: AchievementDefinition = {
      ...DAYS_LOGGED,
      tiers: [
        { tier: "bronze", threshold: 3 },
        { tier: "silver", threshold: 5 },
      ],
    };

    expect(advance(records, HISTORY, [lowered]).unlockedTiers).toEqual([
      {
        achievementId: "days-logged",
        tier: "silver",
        unlockedOn: addDays(FIRST_DAY, 4),
        xp: 100,
      },
    ]);
  });
});

describe("milestoneAdditions, levels", () => {
  it("replays the days and the tiers in date order and dates each level-up", () => {
    const additions = advance(NO_MILESTONE_RECORDS, HISTORY, [BIG_FIRST]);
    const total = totalXpIn(additions);

    expect(additions.levelUps.map((levelUp) => levelUp.level)).toEqual(
      additions.levelUps.map((_, index) => index + 2),
    );
    expect(
      additions.levelUps.slice(0, 2).map((levelUp) => levelUp.date),
    ).toEqual([addDays(FIRST_DAY, 2), addDays(FIRST_DAY, 2)]);
    expect(additions.levelUps.at(-1)?.totalXp).toBeLessThanOrEqual(total);
    expect(total).toBe(
      800 + additions.dailyXp.reduce((sum, day) => sum + day.xp, 0),
    );
  });

  it("records a level once", () => {
    const first = advance(NO_MILESTONE_RECORDS, HISTORY, [BIG_FIRST]);
    const records = withAdditions(NO_MILESTONE_RECORDS, first);

    expect(advance(records, HISTORY, [BIG_FIRST]).levelUps).toEqual([]);
  });
});

describe("milestoneAdditions, traits", () => {
  it("stores the six traits of every week that ended, from the first complete week", () => {
    const { traitWeeks } = advance(NO_MILESTONE_RECORDS);

    expect(traitWeeks).toHaveLength(6);
    expect(texts(traitWeeks.map((week) => week.weekStart))).toEqual(
      Array.from({ length: 6 }, () => "2026-11-09"),
    );
    expect(traitWeeks.find((week) => week.trait === "social")).toMatchObject({
      state: 0,
      reading: { kind: "measured", value: 0 },
    });
  });

  it("stores a week once and continues with the next one", () => {
    const records = withAdditions(
      NO_MILESTONE_RECORDS,
      advance(NO_MILESTONE_RECORDS),
    );

    expect(advance(records).traitWeeks).toEqual([]);
    expect(
      texts(
        advance(records, HISTORY, [], addDays(TODAY, 7)).traitWeeks.map(
          (week) => week.weekStart,
        ),
      ),
    ).toEqual(Array.from({ length: 6 }, () => "2026-11-16"));
    expect(formatCalendarDate(lastEvaluatedWeek(records) ?? TODAY)).toBe(
      "2026-11-09",
    );
  });
});
