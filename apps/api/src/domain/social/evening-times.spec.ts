import { describe, expect, it } from "vitest";
import { socialOuting } from "../../../test/social-outings.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  circularMeanMinute,
  eveningAverages,
  eveningRanges,
  latestDurations,
  longestEvening,
} from "./evening-times.js";
import { periodEndingOn } from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);
const LAST_30_DAYS = periodEndingOn(FRIDAY, 30);

function evening(daysAgo: number, start: string | null, end: string | null) {
  return socialOuting(addDays(FRIDAY, -daysAgo), {
    start,
    end,
    description: `Evening ${String(daysAgo)}`,
  });
}

describe("circularMeanMinute", () => {
  it("averages around midnight, not around noon", () => {
    expect(circularMeanMinute([23 * 60, 25 * 60])).toBe(0);
    expect(circularMeanMinute([23 * 60 + 30, 24 * 60 + 90])).toBe(30);
  });

  it("averages two times of the same evening", () => {
    expect(circularMeanMinute([22 * 60, 23 * 60])).toBe(22 * 60 + 30);
  });

  it("has no mean without a time or when the times cancel out", () => {
    expect(circularMeanMinute([])).toBeNull();
    expect(circularMeanMinute([6 * 60, 18 * 60])).toBeNull();
  });
});

describe("eveningAverages", () => {
  it("is empty without an outing", () => {
    expect(eveningAverages([], LAST_30_DAYS)).toEqual({
      homeMinute: null,
      minutes: null,
      latestReturn: null,
      withoutEnd: 0,
    });
  });

  it("leaves out outings without an end and counts them", () => {
    const averages = eveningAverages(
      [
        evening(1, "20:00", "23:00"),
        evening(2, "21:00", "01:00"),
        evening(3, "20:00", null),
        evening(4, null, null),
        evening(40, "19:00", "05:00"),
      ],
      LAST_30_DAYS,
    );

    expect(averages.homeMinute).toBe(0);
    expect(averages.minutes).toBe(210);
    expect(averages.latestReturn).toEqual({
      date: addDays(FRIDAY, -2),
      minute: 25 * 60,
    });
    expect(averages.withoutEnd).toBe(2);
  });

  it("places an outing that starts before 05:00 after midnight of its log day", () => {
    const averages = eveningAverages(
      [evening(1, "01:00", "03:30")],
      LAST_30_DAYS,
    );

    expect(averages.homeMinute).toBe(3 * 60 + 30);
    expect(averages.latestReturn?.minute).toBe(27 * 60 + 30);
    expect(averages.minutes).toBe(150);
  });
});

describe("eveningRanges", () => {
  it("keeps the timed outings of the period, latest first, nine at most", () => {
    const outings = Array.from({ length: 12 }, (_, index) =>
      evening(index, "20:00", "23:00"),
    );
    const ranges = eveningRanges(
      [...outings, evening(0, "21:00", null)],
      periodEndingOn(FRIDAY, 21),
    );

    expect(ranges.timed).toHaveLength(9);
    expect(ranges.timed[0]?.outing.date).toEqual(FRIDAY);
    expect(ranges.timed[8]?.outing.date).toEqual(addDays(FRIDAY, -8));
    expect(ranges.withoutEnd).toBe(1);
  });
});

describe("durations and the longest evening", () => {
  it("gives the durations of the latest timed outings, oldest first", () => {
    expect(
      latestDurations(
        [
          evening(1, "20:00", "23:00"),
          evening(5, "22:00", "04:00"),
          evening(3, "20:00", null),
        ],
        LAST_30_DAYS,
      ),
    ).toEqual([
      { date: addDays(FRIDAY, -5), minutes: 360 },
      { date: addDays(FRIDAY, -1), minutes: 180 },
    ]);
  });

  it("finds the longest evening and counts those without an end", () => {
    expect(
      longestEvening(
        [
          evening(1, "20:00", "23:00"),
          evening(5, "19:00", "04:30"),
          evening(3, "18:00", null),
        ],
        LAST_30_DAYS,
      ),
    ).toEqual({
      longest: { date: addDays(FRIDAY, -5), minutes: 570 },
      withoutEnd: 1,
    });
    expect(longestEvening([], LAST_30_DAYS)).toEqual({
      longest: null,
      withoutEnd: 0,
    });
  });
});
