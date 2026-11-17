import { describe, expect, it } from "vitest";
import { soberDay } from "../../../../test/score-days.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../calendar/calendar-date.js";
import {
  type LearningActivity,
  learningDays,
  learningReading,
} from "./learning-trait.js";
import { stateReached } from "./trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const NOTHING: LearningActivity = { viewings: [], books: [], senseDays: [] };

function daysAgo(days: number) {
  return addDays(SUNDAY, -days);
}

describe("learningDays", () => {
  it("counts a day with an English episode, ten pages read or a new meaning, once", () => {
    const activity: LearningActivity = {
      viewings: [
        { day: daysAgo(0), audioLanguage: "english" },
        { day: daysAgo(0), audioLanguage: "english" },
        { day: daysAgo(1), audioLanguage: "french" },
      ],
      books: [
        [
          { day: daysAgo(5), page: 40 },
          { day: daysAgo(4), page: 46 },
          { day: daysAgo(3), page: 56 },
        ],
        [{ day: daysAgo(4), page: 4 }],
      ],
      senseDays: [daysAgo(0), daysAgo(2)],
    };

    expect(learningDays(activity).map(formatCalendarDate).sort()).toEqual([
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
      "2026-11-13",
      "2026-11-15",
    ]);
  });
});

describe("learningReading", () => {
  it("is the learning days per week over two weeks against 2", () => {
    const activity: LearningActivity = {
      ...NOTHING,
      senseDays: [daysAgo(0), daysAgo(6), daysAgo(13), daysAgo(14)],
    };

    expect(learningReading(activity, [], SUNDAY)).toEqual({
      kind: "measured",
      value: 1.5,
      lower: 2,
      upper: 2,
    });
  });

  it("puts the glasses on from two days a week", () => {
    const reading = (days: number) =>
      learningReading(
        {
          ...NOTHING,
          senseDays: Array.from({ length: days }, (_, index) => daysAgo(index)),
        },
        [],
        SUNDAY,
      );

    expect(stateReached("learning", reading(3))).toBe(0);
    expect(stateReached("learning", reading(4))).toBe(1);
  });

  it("is without glasses, not without data, when days were logged without learning", () => {
    expect(learningReading(NOTHING, [soberDay(SUNDAY)], SUNDAY)).toMatchObject({
      kind: "measured",
      value: 0,
    });
  });

  it("has no data without a logged day and without an entry in the two weeks", () => {
    expect(
      learningReading(
        { ...NOTHING, senseDays: [daysAgo(14)] },
        [soberDay(daysAgo(14))],
        SUNDAY,
      ).kind,
    ).toBe("no_data");
  });
});
