import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "./calendar-date.js";
import { instantOfLocalTime } from "./local-day.js";

describe("instantOfLocalTime", () => {
  it("turns a Brussels wall time into the instant, in winter and in summer", () => {
    expect(
      instantOfLocalTime(unsafeCalendarDate(2026, 11, 13), 18 * 60 + 30),
    ).toEqual(new Date("2026-11-13T17:30:00Z"));
    expect(instantOfLocalTime(unsafeCalendarDate(2026, 7, 1), 7 * 60)).toEqual(
      new Date("2026-07-01T05:00:00Z"),
    );
  });

  it("handles a time just after midnight", () => {
    expect(instantOfLocalTime(unsafeCalendarDate(2026, 1, 1), 15)).toEqual(
      new Date("2025-12-31T23:15:00Z"),
    );
  });
});
