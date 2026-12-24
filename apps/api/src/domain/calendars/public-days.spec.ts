import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  DEFAULT_HOLIDAY_COUNTRY,
  HOLIDAY_COUNTRIES,
  publicDaysBetween,
  publicDaysOf,
} from "./public-days.js";

function daysByKey(year: number): Record<string, string> {
  return Object.fromEntries(
    publicDaysOf("BE", year).map(({ key, kind, date }) => [
      key,
      `${kind} ${formatCalendarDate(date)}`,
    ]),
  );
}

describe("publicDaysOf", () => {
  it("knows Belgium, the default and only country for now", () => {
    expect(HOLIDAY_COUNTRIES).toEqual(["BE"]);
    expect(DEFAULT_HOLIDAY_COUNTRY).toBe("BE");
  });

  it.each([
    [2025, "2025-04-21", "2025-05-29", "2025-06-09"],
    [2026, "2026-04-06", "2026-05-14", "2026-05-25"],
    [2027, "2027-03-29", "2027-05-06", "2027-05-17"],
    [2028, "2028-04-17", "2028-05-25", "2028-06-05"],
  ])(
    "gives the ten Belgian holidays and the two eves of %i",
    (year, easterMonday, ascension, whitMonday) => {
      const on = (month: number, day: number): string =>
        formatCalendarDate(unsafeCalendarDate(year, month, day));
      expect(daysByKey(year)).toEqual({
        "new-years-day": `holiday ${on(1, 1)}`,
        "easter-monday": `holiday ${easterMonday}`,
        "labour-day": `holiday ${on(5, 1)}`,
        "ascension-day": `holiday ${ascension}`,
        "whit-monday": `holiday ${whitMonday}`,
        "national-day": `holiday ${on(7, 21)}`,
        assumption: `holiday ${on(8, 15)}`,
        "all-saints-day": `holiday ${on(11, 1)}`,
        "armistice-day": `holiday ${on(11, 11)}`,
        "christmas-eve": `eve ${on(12, 24)}`,
        "christmas-day": `holiday ${on(12, 25)}`,
        "new-years-eve": `eve ${on(12, 31)}`,
      });
    },
  );

  it("lists them in the order of the year", () => {
    expect(publicDaysOf("BE", 2026).map(({ key }) => key)).toEqual([
      "new-years-day",
      "easter-monday",
      "labour-day",
      "ascension-day",
      "whit-monday",
      "national-day",
      "assumption",
      "all-saints-day",
      "armistice-day",
      "christmas-eve",
      "christmas-day",
      "new-years-eve",
    ]);
  });
});

describe("publicDaysBetween", () => {
  it("keeps the days of the range, across a new year, both ends included", () => {
    expect(
      publicDaysBetween(
        "BE",
        unsafeCalendarDate(2026, 12, 24),
        unsafeCalendarDate(2027, 1, 1),
      ).map(({ key, date }) => `${key} ${formatCalendarDate(date)}`),
    ).toEqual([
      "christmas-eve 2026-12-24",
      "christmas-day 2026-12-25",
      "new-years-eve 2026-12-31",
      "new-years-day 2027-01-01",
    ]);
  });

  it("gives nothing for a range without one", () => {
    expect(
      publicDaysBetween(
        "BE",
        unsafeCalendarDate(2026, 12, 1),
        unsafeCalendarDate(2026, 12, 23),
      ),
    ).toEqual([]);
  });
});
