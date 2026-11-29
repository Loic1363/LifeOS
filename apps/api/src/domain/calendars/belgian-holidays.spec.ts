import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  belgianHolidays,
  belgianHolidaysBetween,
  easterSunday,
  holidayOccurrence,
} from "./belgian-holidays.js";

function datesByName(year: number): Record<string, string> {
  return Object.fromEntries(
    belgianHolidays(year).map((holiday) => [
      holiday.name,
      formatCalendarDate(holiday.date),
    ]),
  );
}

function fixedHolidays(year: number): Record<string, string> {
  return {
    "New Year's Day": `${String(year)}-01-01`,
    "Labour Day": `${String(year)}-05-01`,
    "National Day": `${String(year)}-07-21`,
    Assumption: `${String(year)}-08-15`,
    "All Saints' Day": `${String(year)}-11-01`,
    "Armistice Day": `${String(year)}-11-11`,
    "Christmas Day": `${String(year)}-12-25`,
  };
}

describe("easterSunday", () => {
  it.each([
    [1818, "1818-03-22"],
    [1943, "1943-04-25"],
    [2000, "2000-04-23"],
    [2008, "2008-03-23"],
    [2011, "2011-04-24"],
    [2019, "2019-04-21"],
    [2024, "2024-03-31"],
    [2025, "2025-04-20"],
    [2026, "2026-04-05"],
    [2027, "2027-03-28"],
    [2030, "2030-04-21"],
    [2038, "2038-04-25"],
  ])("falls on the known date in %i", (year, expected) => {
    expect(formatCalendarDate(easterSunday(year))).toBe(expected);
  });
});

describe("belgianHolidays", () => {
  it.each([
    [2024, "2024-04-01", "2024-05-09", "2024-05-20"],
    [2025, "2025-04-21", "2025-05-29", "2025-06-09"],
    [2026, "2026-04-06", "2026-05-14", "2026-05-25"],
    [2027, "2027-03-29", "2027-05-06", "2027-05-17"],
    [2030, "2030-04-22", "2030-05-30", "2030-06-10"],
    [2038, "2038-04-26", "2038-06-03", "2038-06-14"],
  ])(
    "gives the ten legal holidays of %i",
    (year, easterMonday, ascension, whitMonday) => {
      expect(datesByName(year)).toEqual({
        ...fixedHolidays(year),
        "Easter Monday": easterMonday,
        "Ascension Day": ascension,
        "Whit Monday": whitMonday,
      });
    },
  );

  it("lists them in the order of the year", () => {
    expect(belgianHolidays(2026).map((holiday) => holiday.name)).toEqual([
      "New Year's Day",
      "Easter Monday",
      "Labour Day",
      "Ascension Day",
      "Whit Monday",
      "National Day",
      "Assumption",
      "All Saints' Day",
      "Armistice Day",
      "Christmas Day",
    ]);
  });

  it("keeps both holidays when Ascension Day falls on Labour Day", () => {
    const firstOfMay = belgianHolidays(2008).filter(
      (holiday) => formatCalendarDate(holiday.date) === "2008-05-01",
    );

    expect(firstOfMay.map((holiday) => holiday.name).sort()).toEqual([
      "Ascension Day",
      "Labour Day",
    ]);
    expect(belgianHolidays(2008)).toHaveLength(10);
  });
});

describe("belgianHolidaysBetween", () => {
  it("keeps the holidays inside the range, bounds included", () => {
    expect(
      belgianHolidaysBetween(
        unsafeCalendarDate(2026, 11, 1),
        unsafeCalendarDate(2026, 11, 11),
      ).map((holiday) => holiday.name),
    ).toEqual(["All Saints' Day", "Armistice Day"]);
    expect(
      belgianHolidaysBetween(
        unsafeCalendarDate(2026, 11, 2),
        unsafeCalendarDate(2026, 11, 10),
      ),
    ).toEqual([]);
  });

  it("crosses the new year", () => {
    expect(
      belgianHolidaysBetween(
        unsafeCalendarDate(2026, 12, 20),
        unsafeCalendarDate(2027, 4, 1),
      ).map((holiday) => formatCalendarDate(holiday.date)),
    ).toEqual(["2026-12-25", "2027-01-01", "2027-03-29"]);
  });
});

describe("holidayOccurrence", () => {
  it("is an all-day entry of the Belgian holidays calendar", () => {
    const armistice = belgianHolidays(2026).find(
      (holiday) => holiday.key === "armistice-day",
    );

    expect(armistice && holidayOccurrence(armistice)).toEqual({
      key: "holiday-armistice-day@2026-11-11",
      kind: "holiday",
      calendarId: null,
      source: "belgianHolidays",
      eventId: null,
      title: "Armistice Day",
      allDay: true,
      startDate: unsafeCalendarDate(2026, 11, 11),
      startMinute: null,
      endDate: unsafeCalendarDate(2026, 11, 11),
      endMinute: null,
      recurring: false,
      run: null,
      plan: null,
    });
  });
});
