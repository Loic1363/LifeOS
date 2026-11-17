import { describe, expect, it } from "vitest";
import { outingDay, soberDay } from "../../../../test/score-days.js";
import { addDays, unsafeCalendarDate } from "../../calendar/calendar-date.js";
import { emptyDayLog } from "../../day/day-log.js";
import { socialReading } from "./social-trait.js";
import { stateReached } from "./trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);

describe("socialReading", () => {
  it("is the outings per week over four weeks against 25 % and 75 % of the weekly target", () => {
    const days = [
      outingDay(SUNDAY, 2),
      outingDay(addDays(SUNDAY, -27), 2),
      outingDay(addDays(SUNDAY, -28), 5),
    ];

    expect(socialReading(days, 2, SUNDAY)).toEqual({
      kind: "measured",
      value: 1,
      lower: 0.5,
      upper: 1.5,
    });
  });

  it("reaches hunched, neutral and upright at the thresholds of the default target", () => {
    const reading = (outings: number) =>
      socialReading([outingDay(SUNDAY, outings)], null, SUNDAY);

    expect(stateReached("social", reading(1))).toBe(0);
    expect(stateReached("social", reading(2))).toBe(1);
    expect(stateReached("social", reading(5))).toBe(1);
    expect(stateReached("social", reading(6))).toBe(2);
  });

  it("follows the weekly target", () => {
    expect(socialReading([outingDay(SUNDAY)], 4, SUNDAY)).toMatchObject({
      lower: 1,
      upper: 3,
    });
  });

  it("is hunched, not without data, when days were logged without an outing", () => {
    expect(socialReading([soberDay(SUNDAY)], 2, SUNDAY)).toMatchObject({
      kind: "measured",
      value: 0,
    });
  });

  it("has no data without a logged day in the four weeks", () => {
    expect(
      socialReading(
        [emptyDayLog(SUNDAY), outingDay(addDays(SUNDAY, -28))],
        2,
        SUNDAY,
      ).kind,
    ).toBe("no_data");
  });
});
