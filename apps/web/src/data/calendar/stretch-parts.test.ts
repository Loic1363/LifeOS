import { describe, expect, it } from "vitest";
import {
  brusselsMoment,
  brusselsWallTime,
  instantOfBrusselsTime,
} from "./brussels-time";
import { instantOfLogTime, isWithinLogDay, logTimeOf } from "./log-day";
import { stretchParts, type StretchParts } from "./stretch-parts";

function at(text: string): Date {
  return new Date(text);
}

function parts(overrides: Partial<StretchParts>): StretchParts {
  return { months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, ...overrides };
}

describe("brusselsWallTime and instantOfBrusselsTime", () => {
  it("read the Brussels clock in winter and in summer, to the second", () => {
    expect(brusselsWallTime(at("2026-11-13T15:28:07Z"))).toEqual({
      year: 2026,
      month: 11,
      day: 13,
      hour: 16,
      minute: 28,
      second: 7,
    });
    expect(brusselsWallTime(at("2026-07-01T22:30:00Z"))).toMatchObject({
      day: 2,
      hour: 0,
      minute: 30,
    });
  });

  it("turn a Brussels wall time back into its instant", () => {
    for (const text of [
      "2026-11-13T15:28:07Z",
      "2026-07-01T22:30:00Z",
      "2026-03-29T00:59:59Z",
      "2026-03-29T01:00:00Z",
      "2026-10-25T01:30:00Z",
    ]) {
      expect(instantOfBrusselsTime(brusselsWallTime(at(text)))).toEqual(
        at(text),
      );
    }
  });

  it("carry days past the end of a month", () => {
    expect(
      instantOfBrusselsTime({
        year: 2026,
        month: 1,
        day: 32,
        hour: 5,
        minute: 0,
        second: 0,
      }),
    ).toEqual(at("2026-02-01T04:00:00Z"));
  });

  it("keeps the minute of the day of the existing moment", () => {
    expect(brusselsMoment(at("2026-11-13T15:28:07Z"))).toEqual({
      date: "2026-11-13",
      minute: 16 * 60 + 28,
    });
  });
});

describe("stretchParts", () => {
  it("is zero at the start and never negative", () => {
    const start = at("2026-11-13T15:28:00Z");

    expect(stretchParts(start, start)).toEqual(parts({}));
    expect(stretchParts(start, at("2026-11-13T15:27:00Z"))).toEqual(parts({}));
  });

  it("counts hours, minutes and seconds under one day", () => {
    expect(
      stretchParts(at("2026-11-13T15:28:00Z"), at("2026-11-13T20:40:08Z")),
    ).toEqual(parts({ hours: 5, minutes: 12, seconds: 8 }));
  });

  it("passes from 59 min 59 s to one hour", () => {
    const start = at("2026-11-13T15:28:00Z");

    expect(stretchParts(start, at("2026-11-13T16:27:59Z"))).toEqual(
      parts({ minutes: 59, seconds: 59 }),
    );
    expect(stretchParts(start, at("2026-11-13T16:28:00Z"))).toEqual(
      parts({ hours: 1 }),
    );
  });

  it("passes from 23 h 59 min 59 s to one day", () => {
    const start = at("2026-11-13T15:28:00Z");

    expect(stretchParts(start, at("2026-11-14T15:27:59Z"))).toEqual(
      parts({ hours: 23, minutes: 59, seconds: 59 }),
    );
    expect(stretchParts(start, at("2026-11-14T15:28:00Z"))).toEqual(
      parts({ days: 1 }),
    );
  });

  it("counts days, hours and minutes inside a month", () => {
    expect(
      stretchParts(at("2026-11-10T15:28:00Z"), at("2026-11-13T19:40:30Z")),
    ).toEqual(parts({ days: 3, hours: 4, minutes: 12, seconds: 30 }));
  });

  it("passes to one month on the same day of the next month, whatever its length", () => {
    const sixthOfOctober = at("2026-10-06T16:00:00Z");

    expect(stretchParts(sixthOfOctober, at("2026-11-06T16:59:59Z"))).toEqual(
      parts({ days: 30, hours: 23, minutes: 59, seconds: 59 }),
    );
    expect(stretchParts(sixthOfOctober, at("2026-11-06T17:00:00Z"))).toEqual(
      parts({ months: 1 }),
    );
    expect(
      stretchParts(at("2026-02-06T16:00:00Z"), at("2026-03-06T15:59:59Z")),
    ).toEqual(parts({ days: 27, hours: 23, minutes: 59, seconds: 59 }));
    expect(
      stretchParts(at("2026-02-06T16:00:00Z"), at("2026-03-06T16:00:00Z")),
    ).toEqual(parts({ months: 1 }));
  });

  it("counts months, days and hours over several months", () => {
    expect(
      stretchParts(at("2026-09-10T10:00:00Z"), at("2026-11-13T15:50:09Z")),
    ).toEqual(parts({ months: 2, days: 3, hours: 4, minutes: 50, seconds: 9 }));
  });

  it("falls on the last day when the month is shorter, at the end of a month", () => {
    const endOfJanuary = at("2026-01-31T09:00:00Z");

    expect(stretchParts(endOfJanuary, at("2026-02-28T08:59:59Z"))).toEqual(
      parts({ days: 27, hours: 23, minutes: 59, seconds: 59 }),
    );
    expect(stretchParts(endOfJanuary, at("2026-02-28T09:00:00Z"))).toEqual(
      parts({ months: 1 }),
    );
    expect(stretchParts(endOfJanuary, at("2026-03-01T08:00:00Z"))).toEqual(
      parts({ months: 1, hours: 23 }),
    );
    expect(stretchParts(endOfJanuary, at("2026-03-31T08:00:00Z"))).toEqual(
      parts({ months: 2 }),
    );
    expect(
      stretchParts(at("2024-01-31T09:00:00Z"), at("2024-02-29T09:00:00Z")),
    ).toEqual(parts({ months: 1 }));
  });

  it("crosses a year", () => {
    expect(
      stretchParts(at("2025-12-20T12:00:00Z"), at("2026-01-22T13:00:00Z")),
    ).toEqual(parts({ months: 1, days: 2, hours: 1 }));
  });

  it("reaches one day after 23 hours over the change of March", () => {
    const noonBeforeTheChange = at("2026-03-28T11:00:00Z");

    expect(
      stretchParts(noonBeforeTheChange, at("2026-03-29T09:59:59Z")),
    ).toEqual(parts({ hours: 22, minutes: 59, seconds: 59 }));
    expect(
      stretchParts(noonBeforeTheChange, at("2026-03-29T10:00:00Z")),
    ).toEqual(parts({ days: 1 }));
    expect(
      stretchParts(noonBeforeTheChange, at("2026-03-30T12:30:00Z")),
    ).toEqual(parts({ days: 2, hours: 2, minutes: 30 }));
  });

  it("reads 24 h 30 min before one day over the change of October", () => {
    const noonBeforeTheChange = at("2026-10-24T10:00:00Z");

    expect(
      stretchParts(noonBeforeTheChange, at("2026-10-25T09:59:59Z")),
    ).toEqual(parts({ hours: 23, minutes: 59, seconds: 59 }));
    expect(
      stretchParts(noonBeforeTheChange, at("2026-10-25T10:30:00Z")),
    ).toEqual(parts({ hours: 24, minutes: 30 }));
    expect(
      stretchParts(noonBeforeTheChange, at("2026-10-25T10:59:59Z")),
    ).toEqual(parts({ hours: 24, minutes: 59, seconds: 59 }));
    expect(
      stretchParts(noonBeforeTheChange, at("2026-10-25T11:00:00Z")),
    ).toEqual(parts({ days: 1 }));
  });

  it("counts real hours inside the night of a change", () => {
    expect(
      stretchParts(at("2026-03-28T23:30:00Z"), at("2026-03-29T02:30:00Z")),
    ).toEqual(parts({ hours: 3 }));
    expect(
      stretchParts(at("2026-10-24T22:30:00Z"), at("2026-10-25T02:30:00Z")),
    ).toEqual(parts({ hours: 4 }));
  });

  it("keeps calendar months over a change", () => {
    expect(
      stretchParts(at("2026-03-10T11:00:00Z"), at("2026-04-10T10:00:00Z")),
    ).toEqual(parts({ months: 1 }));
    expect(
      stretchParts(at("2026-10-10T10:00:00Z"), at("2026-11-10T11:00:00Z")),
    ).toEqual(parts({ months: 1 }));
  });
});

describe("the log day", () => {
  it("places a time from five in the morning on the date of the log", () => {
    expect(instantOfLogTime("2026-11-13", "05:00")).toEqual(
      at("2026-11-13T04:00:00Z"),
    );
    expect(instantOfLogTime("2026-11-13", "16:28")).toEqual(
      at("2026-11-13T15:28:00Z"),
    );
    expect(instantOfLogTime("2026-11-13", "23:59")).toEqual(
      at("2026-11-13T22:59:00Z"),
    );
  });

  it("places a time before five on the next calendar day", () => {
    expect(instantOfLogTime("2026-11-13", "00:00")).toEqual(
      at("2026-11-13T23:00:00Z"),
    );
    expect(instantOfLogTime("2026-11-13", "01:30")).toEqual(
      at("2026-11-14T00:30:00Z"),
    );
    expect(instantOfLogTime("2026-11-13", "04:59")).toEqual(
      at("2026-11-14T03:59:00Z"),
    );
    expect(instantOfLogTime("2026-12-31", "01:30")).toEqual(
      at("2027-01-01T00:30:00Z"),
    );
  });

  it("follows the changes of March and October", () => {
    expect(instantOfLogTime("2026-03-28", "04:00")).toEqual(
      at("2026-03-29T02:00:00Z"),
    );
    expect(instantOfLogTime("2026-10-24", "04:00")).toEqual(
      at("2026-10-25T03:00:00Z"),
    );
  });

  it("reads an instant back as its Brussels time", () => {
    expect(logTimeOf(at("2026-11-13T15:28:59Z"))).toBe("16:28");
    expect(logTimeOf(at("2026-11-14T00:30:00Z"))).toBe("01:30");
    expect(logTimeOf(at("2026-07-01T22:05:00Z"))).toBe("00:05");
  });

  it("keeps every time it places inside the window of its log", () => {
    for (const time of ["05:00", "12:00", "23:59", "00:00", "04:59"] as const) {
      expect(
        isWithinLogDay(instantOfLogTime("2026-11-13", time), "2026-11-13"),
      ).toBe(true);
    }
  });

  it("runs the window from five to five", () => {
    expect(isWithinLogDay(at("2026-11-13T03:59:59Z"), "2026-11-13")).toBe(
      false,
    );
    expect(isWithinLogDay(at("2026-11-13T04:00:00Z"), "2026-11-13")).toBe(true);
    expect(isWithinLogDay(at("2026-11-14T03:59:59Z"), "2026-11-13")).toBe(true);
    expect(isWithinLogDay(at("2026-11-14T04:00:00Z"), "2026-11-13")).toBe(
      false,
    );
    expect(isWithinLogDay(at("2026-03-29T02:59:59Z"), "2026-03-28")).toBe(true);
    expect(isWithinLogDay(at("2026-03-29T03:00:00Z"), "2026-03-28")).toBe(
      false,
    );
    expect(isWithinLogDay(at("2026-10-25T03:59:59Z"), "2026-10-24")).toBe(true);
    expect(isWithinLogDay(at("2026-10-25T04:00:00Z"), "2026-10-24")).toBe(
      false,
    );
  });
});
