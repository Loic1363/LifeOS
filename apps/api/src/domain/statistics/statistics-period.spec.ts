import { describe, expect, it } from "vitest";
import { TUESDAY_15_DECEMBER } from "../../../test/statistics-series.js";
import { type CalendarDate, addDays } from "../calendar/calendar-date.js";
import {
  loadedPeriod,
  sentencePeriod,
  sentencePeriodText,
  shownPeriod,
} from "./statistics-period.js";

function ago(days: number): CalendarDate {
  return addDays(TUESDAY_15_DECEMBER, -days);
}

describe("the period shown", () => {
  it("runs from the start date when no length is asked", () => {
    expect(shownPeriod(null, ago(20), TUESDAY_15_DECEMBER)).toEqual({
      from: ago(20),
      to: TUESDAY_15_DECEMBER,
      days: 21,
    });
    expect(
      shownPeriod(null, TUESDAY_15_DECEMBER, TUESDAY_15_DECEMBER).days,
    ).toBe(1);
  });

  it.each([
    [30, 400, 30],
    [90, 400, 90],
    [365, 400, 365],
    [30, 20, 21],
    [90, 89, 90],
    [365, 120, 121],
  ] as const)(
    "of %d days, started %d days ago, lasts %d days",
    (asked, started, days) => {
      expect(shownPeriod(asked, ago(started), TUESDAY_15_DECEMBER)).toEqual({
        from: ago(days - 1),
        to: TUESDAY_15_DECEMBER,
        days,
      });
    },
  );
});

describe("the period loaded", () => {
  it("adds the six days an average looks back, without passing the start date", () => {
    expect(loadedPeriod(365, ago(900), TUESDAY_15_DECEMBER).days).toBe(371);
    expect(loadedPeriod(30, ago(900), TUESDAY_15_DECEMBER).days).toBe(96);
    expect(loadedPeriod(365, ago(40), TUESDAY_15_DECEMBER).from).toEqual(
      ago(40),
    );
    expect(loadedPeriod(null, ago(900), TUESDAY_15_DECEMBER).days).toBe(901);
  });
});

describe("the period of the sentences", () => {
  it("is 90 days, or less since a closer start date, and says so", () => {
    const full = sentencePeriod(ago(200), TUESDAY_15_DECEMBER);
    const short = sentencePeriod(ago(20), TUESDAY_15_DECEMBER);

    expect(full.days).toBe(90);
    expect(sentencePeriodText(full, "en")).toBe("over the last 90 days");
    expect(short.days).toBe(21);
    expect(sentencePeriodText(short, "en")).toBe("since 25 Nov");
  });
});
