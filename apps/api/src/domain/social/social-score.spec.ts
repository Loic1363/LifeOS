import { describe, expect, it } from "vitest";
import { testSleep } from "../../../test/garmin-records.js";
import { outingDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { isoWeekOf } from "../calendar/iso-week.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import {
  NO_LEARNING,
  type ScoreSources,
  evolutionScore,
} from "../score/evolution-score.js";
import { scoreWeekDates } from "../score/score-history.js";
import { wholeTotal } from "../score/whole-score.js";
import { outingWeeks } from "./outing-weeks.js";
import { socialPoints, socialScore } from "./social-score.js";
import type { SocialOuting } from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);

function sourcesWith(outingDays: readonly CalendarDate[]): ScoreSources {
  return {
    days: outingDays.map((date) => outingDay(date)),
    weights: [],
    sleeps: [testSleep(addDays(FRIDAY, -1), { score: 80 })],
    activities: [],
    gymDays: [],
    homeOccurrences: [],
    learning: NO_LEARNING,
    goals: EMPTY_GOALS,
  };
}

function outingsOn(dates: readonly CalendarDate[]): readonly SocialOuting[] {
  return dates.map((date) => ({
    date,
    position: 0,
    description: "Dinner",
    startMinute: null,
    endMinute: null,
    people: [],
  }));
}

const EVERY_FOURTH_DAY = Array.from({ length: 30 }, (_, index) =>
  addDays(FRIDAY, -4 * index),
);

describe("socialPoints", () => {
  it("is the Social pillar in whole points, as the score answers it", () => {
    const score = evolutionScore(sourcesWith(EVERY_FOURTH_DAY), FRIDAY);
    const pillar = score.pillars.find(({ key }) => key === "social");

    expect(socialPoints(score)).toBe(Math.round(pillar?.points ?? -1));
    expect(socialPoints(evolutionScore(sourcesWith([]), FRIDAY))).toBe(0);
  });
});

describe("socialScore", () => {
  const sources = sourcesWith(EVERY_FOURTH_DAY);
  const history = scoreWeekDates(addDays(FRIDAY, -7 * 15), FRIDAY).map(
    ({ week, date }) => ({ week, date, score: evolutionScore(sources, date) }),
  );
  const current = evolutionScore(sources, FRIDAY);
  const earlier = evolutionScore(sources, addDays(FRIDAY, -30));
  const weeks = outingWeeks(
    outingsOn(EVERY_FOURTH_DAY),
    EVERY_FOURTH_DAY.at(-1) ?? null,
    FRIDAY,
  );

  it("gives the points, their change and their share of the total", () => {
    const score = socialScore(current, earlier, history, weeks, 2);

    expect(score.points).toBe(socialPoints(current));
    expect(score.maximum).toBe(300);
    expect(score.change).toBe(socialPoints(current) - socialPoints(earlier));
    expect(score.total).toBe(wholeTotal(current));
    expect(score.totalMaximum).toBe(1000);
    expect(score.share).toBeCloseTo(score.points / score.total);
  });

  it("gives the 14 latest weeks, the current one last, with the goal reached by their outings", () => {
    const score = socialScore(current, earlier, history, weeks, 2);
    const last = score.weeks.at(-1);

    expect(score.weeks).toHaveLength(14);
    expect(last?.week).toEqual(isoWeekOf(FRIDAY));
    expect(last?.current).toBe(true);
    expect(score.weeks.slice(0, -1).every(({ current }) => !current)).toBe(
      true,
    );
    expect(score.weeks.map(({ reachedGoal }) => reachedGoal)).toEqual(
      score.weeks.map(({ week }) => {
        const counted = weeks.find(
          (item) =>
            item.week.year === week.year && item.week.week === week.week,
        );
        return (counted?.count ?? 0) >= 2;
      }),
    );
  });

  it("has no share while the total is zero", () => {
    const nothing = evolutionScore({ ...sourcesWith([]), sleeps: [] }, FRIDAY);

    expect(socialScore(nothing, nothing, [], [], 2)).toMatchObject({
      points: 0,
      change: 0,
      total: 0,
      share: null,
      weeks: [],
    });
  });
});
