import { describe, expect, it } from "vitest";
import { testSleep } from "../../../../test/garmin-records.js";
import { addDays, unsafeCalendarDate } from "../../calendar/calendar-date.js";
import { sleepReading } from "./sleep-trait.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const HOUR = 3600;

describe("sleepReading", () => {
  it("averages the nights of the fourteen days ending on the week end, against 6 h and 7 h", () => {
    const sleeps = [
      testSleep(SUNDAY, { totalSeconds: 7 * HOUR }),
      testSleep(addDays(SUNDAY, -13), { totalSeconds: 6 * HOUR }),
      testSleep(addDays(SUNDAY, -14), { totalSeconds: 3 * HOUR }),
      testSleep(addDays(SUNDAY, 1), { totalSeconds: 9 * HOUR }),
    ];

    expect(sleepReading(sleeps, SUNDAY)).toEqual({
      kind: "measured",
      value: 6.5,
      lower: 6,
      upper: 7,
    });
  });

  it("skips nights without a duration and implausible ones", () => {
    const sleeps = [
      testSleep(SUNDAY, { totalSeconds: 8 * HOUR }),
      testSleep(addDays(SUNDAY, -1), { totalSeconds: null }),
      testSleep(addDays(SUNDAY, -2), { totalSeconds: 2 * HOUR }),
      testSleep(addDays(SUNDAY, -3), { totalSeconds: 13 * HOUR }),
    ];

    expect(sleepReading(sleeps, SUNDAY).value).toBe(8);
  });

  it("has no data without a night in the window", () => {
    const sleeps = [testSleep(addDays(SUNDAY, -14))];

    expect(sleepReading(sleeps, SUNDAY).kind).toBe("no_data");
    expect(sleepReading([], SUNDAY).kind).toBe("no_data");
  });
});
