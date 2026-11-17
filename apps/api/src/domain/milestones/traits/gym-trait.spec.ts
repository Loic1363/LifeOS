import { describe, expect, it } from "vitest";
import { soberDay } from "../../../../test/score-days.js";
import { addDays, unsafeCalendarDate } from "../../calendar/calendar-date.js";
import type { DaySets } from "../../gym/gym-session.js";
import { gymReading } from "./gym-trait.js";
import { stateReached } from "./trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);

function sessions(count: number): readonly DaySets[] {
  return Array.from({ length: count }, (_, index) => ({
    date: addDays(SUNDAY, -index),
    sets: 6,
  }));
}

describe("gymReading", () => {
  it("is the sessions per week over four weeks against one third and five sixths of the weekly target", () => {
    const gymDays: readonly DaySets[] = [
      ...sessions(8),
      { date: addDays(SUNDAY, -20), sets: 2 },
      { date: addDays(SUNDAY, -28), sets: 9 },
    ];

    expect(gymReading(gymDays, [], 3, SUNDAY)).toEqual({
      kind: "measured",
      value: 2,
      lower: 1,
      upper: 2.5,
    });
  });

  it("reaches soft, taking shape and defined at the thresholds of the default target", () => {
    const reading = (count: number) =>
      gymReading(sessions(count), [], null, SUNDAY);

    expect(stateReached("gym", reading(3))).toBe(0);
    expect(stateReached("gym", reading(4))).toBe(1);
    expect(stateReached("gym", reading(9))).toBe(1);
    expect(stateReached("gym", reading(10))).toBe(2);
  });

  it("is soft, not without data, when days were logged without a workout", () => {
    expect(gymReading([], [soberDay(SUNDAY)], 3, SUNDAY)).toMatchObject({
      kind: "measured",
      value: 0,
    });
  });

  it("has no data without a logged day and without a workout in the four weeks", () => {
    expect(
      gymReading(
        [{ date: addDays(SUNDAY, -28), sets: 9 }],
        [soberDay(addDays(SUNDAY, -28))],
        3,
        SUNDAY,
      ).kind,
    ).toBe("no_data");
  });
});
