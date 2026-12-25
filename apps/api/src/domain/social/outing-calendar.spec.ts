import { describe, expect, it } from "vitest";
import { socialOuting } from "../../../test/social-outings.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { monthComparison, outingMatrix } from "./outing-calendar.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);

describe("monthComparison", () => {
  it("compares the month so far with the same days of the month before", () => {
    const outings = [
      socialOuting(unsafeCalendarDate(2026, 12, 1)),
      socialOuting(FRIDAY),
      socialOuting(unsafeCalendarDate(2026, 11, 25)),
      socialOuting(unsafeCalendarDate(2026, 11, 26)),
    ];

    expect(
      monthComparison(outings, FRIDAY, unsafeCalendarDate(2026, 1, 1)),
    ).toMatchObject({ days: 25, count: 2, earlierDays: 25, earlierCount: 1 });
  });

  it("stops at the end of a shorter month before", () => {
    const march = unsafeCalendarDate(2026, 3, 31);
    const comparison = monthComparison(
      [socialOuting(unsafeCalendarDate(2026, 2, 28))],
      march,
      unsafeCalendarDate(2026, 1, 1),
    );

    expect(comparison.earlierDays).toBe(28);
    expect(comparison.earlierCount).toBe(1);
  });

  it("compares January with the December of the year before", () => {
    const comparison = monthComparison(
      [socialOuting(unsafeCalendarDate(2025, 12, 3))],
      unsafeCalendarDate(2026, 1, 5),
      unsafeCalendarDate(2025, 1, 1),
    );

    expect(formatCalendarDate(comparison.earlierMonth)).toBe("2025-12-01");
    expect(comparison.earlierCount).toBe(1);
  });

  it("has no earlier count when the month before was not fully counted", () => {
    expect(
      monthComparison([], FRIDAY, unsafeCalendarDate(2026, 11, 2)).earlierCount,
    ).toBeNull();
    expect(monthComparison([], FRIDAY, null)).toMatchObject({
      count: 0,
      earlierCount: null,
    });
  });
});

describe("outingMatrix", () => {
  it("starts on the first counted day and lists the days with outings", () => {
    const first = addDays(FRIDAY, -20);
    const matrix = outingMatrix(
      [
        socialOuting(addDays(FRIDAY, -25)),
        socialOuting(addDays(FRIDAY, -3), { position: 1, description: "Bar" }),
        socialOuting(addDays(FRIDAY, -3), {
          position: 0,
          description: "Lunch",
        }),
        socialOuting(FRIDAY, { description: "Dinner" }),
        socialOuting(addDays(FRIDAY, 1)),
      ],
      first,
      FRIDAY,
    );

    expect(formatCalendarDate(matrix.from)).toBe("2026-12-05");
    expect(matrix.days).toEqual([
      { date: addDays(FRIDAY, -3), count: 2, descriptions: ["Lunch", "Bar"] },
      { date: FRIDAY, count: 1, descriptions: ["Dinner"] },
    ]);
  });

  it("covers a year at most", () => {
    const matrix = outingMatrix([], unsafeCalendarDate(2020, 1, 1), FRIDAY);

    expect(formatCalendarDate(matrix.from)).toBe("2025-12-26");
  });

  it("is today alone and empty when nothing is logged", () => {
    expect(outingMatrix([], null, FRIDAY)).toEqual({ from: FRIDAY, days: [] });
  });
});
