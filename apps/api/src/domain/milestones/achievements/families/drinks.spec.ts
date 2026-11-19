import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import { drinkingDay, soberDay } from "../../../../../test/score-days.js";
import {
  type CalendarDate,
  calendarDateRange,
  unsafeCalendarDate,
} from "../../../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../../../day/day-log.js";

function waterDay(date: CalendarDate, bottles: number): DayLog {
  return {
    ...emptyDayLog(date),
    drinks: [
      { type: "water", sizeMl: 500, quantity: bottles, abvPercent: null },
    ],
  };
}

function soberSpan(from: number, to: number): readonly DayLog[] {
  return calendarDateRange(daysAgo(from), daysAgo(to)).map(soberDay);
}

const HISTORY = historyWith({
  days: [
    ...soberSpan(15, 9),
    drinkingDay(daysAgo(8)),
    emptyDayLog(daysAgo(7)),
    ...soberSpan(6, 2),
    waterDay(daysAgo(1), 4),
    waterDay(daysAgo(0), 3),
  ],
});

describe("alcohol-free-days", () => {
  it("counts the logged days without alcohol, an empty day left out", () => {
    expect(pointsOf("alcohol-free-days", HISTORY).at(-1)).toEqual([
      "2026-11-17",
      14,
    ]);
  });

  it("counts those on chosen days", () => {
    expect(
      pointsOf("alcohol-free-days", HISTORY, {
        weekday: "friday",
        dayOfMonth: 13,
      }),
    ).toEqual([["2026-11-13", 1]]);
    expect(
      pointsOf("alcohol-free-days", HISTORY, { monthDay: "12-31" }),
    ).toEqual([]);
  });
});

describe("alcohol-free-days-in-a-row", () => {
  it("is the longest run of consecutive logged days without alcohol", () => {
    expect(pointsOf("alcohol-free-days-in-a-row", HISTORY).at(-1)).toEqual([
      "2026-11-08",
      7,
    ]);
  });
});

describe("alcohol-free-periods", () => {
  it("counts the weekends whose Friday, Saturday and Sunday are all logged without alcohol", () => {
    expect(
      pointsOf("alcohol-free-periods", HISTORY, { period: "weekend" }),
    ).toEqual([
      ["2026-11-08", 1],
      ["2026-11-15", 2],
    ]);
  });

  it("leaves out a weekend with a drink or with a day that is not logged", () => {
    const history = historyWith({
      days: [
        soberDay(daysAgo(11)),
        drinkingDay(daysAgo(10)),
        soberDay(daysAgo(9)),
        soberDay(daysAgo(4)),
        soberDay(daysAgo(2)),
      ],
    });

    expect(
      pointsOf("alcohol-free-periods", history, { period: "weekend" }),
    ).toEqual([]);
  });

  it("counts the weeks whose seven days are all logged without alcohol", () => {
    expect(
      pointsOf("alcohol-free-periods", HISTORY, { period: "week" }),
    ).toEqual([["2026-11-08", 1]]);
  });

  it("does not count a period that has not ended", () => {
    const history = historyWith({ days: soberSpan(1, 0) });

    expect(
      pointsOf("alcohol-free-periods", history, { period: "week" }),
    ).toEqual([]);
  });

  it("counts whole months, or one month of the year", () => {
    const february = historyWith({
      days: calendarDateRange(
        unsafeCalendarDate(2026, 2, 1),
        unsafeCalendarDate(2026, 2, 28),
      ).map(soberDay),
    });

    expect(
      pointsOf("alcohol-free-periods", february, { period: "month" }),
    ).toEqual([["2026-02-28", 1]]);
    expect(
      pointsOf("alcohol-free-periods", february, { period: "month", month: 2 }),
    ).toEqual([["2026-02-28", 1]]);
    expect(
      pointsOf("alcohol-free-periods", february, { period: "month", month: 1 }),
    ).toEqual([]);
  });

  it("counts the week that holds a given day of the year, and nothing while no day is given", () => {
    expect(
      pointsOf("alcohol-free-periods", HISTORY, {
        period: "week",
        around: "11-05",
      }),
    ).toEqual([["2026-11-08", 1]]);
    expect(
      pointsOf("alcohol-free-periods", HISTORY, {
        period: "week",
        around: "11-12",
      }),
    ).toEqual([]);
    expect(
      pointsOf("alcohol-free-periods", HISTORY, {
        period: "week",
        around: null,
      }),
    ).toEqual([]);
  });
});

describe("alcohol-free-periods around the birthday", () => {
  const BIRTHDAY_WEEK = { period: "week", around: "birthday" };

  it("counts the week that holds the birthday of the profile", () => {
    expect(
      pointsOf(
        "alcohol-free-periods",
        { ...HISTORY, birthday: { month: 11, day: 5 } },
        BIRTHDAY_WEEK,
      ),
    ).toEqual([["2026-11-08", 1]]);
    expect(
      pointsOf(
        "alcohol-free-periods",
        { ...HISTORY, birthday: { month: 11, day: 12 } },
        BIRTHDAY_WEEK,
      ),
    ).toEqual([]);
  });

  it("counts nothing while the profile has no birth date", () => {
    expect(pointsOf("alcohol-free-periods", HISTORY, BIRTHDAY_WEEK)).toEqual(
      [],
    );
  });

  it("keeps a day given in the file whatever the birthday is", () => {
    expect(
      pointsOf(
        "alcohol-free-periods",
        { ...HISTORY, birthday: { month: 11, day: 12 } },
        { period: "week", around: "11-05" },
      ),
    ).toEqual([["2026-11-08", 1]]);
  });

  it("takes 28 February for a 29 February birthday in a year without it", () => {
    const lateFebruary = historyWith({
      days: calendarDateRange(
        unsafeCalendarDate(2026, 2, 16),
        unsafeCalendarDate(2026, 2, 22),
      ).map(soberDay),
      birthday: { month: 2, day: 29 },
    });
    const lastWeekOfFebruary = historyWith({
      days: calendarDateRange(
        unsafeCalendarDate(2026, 2, 23),
        unsafeCalendarDate(2026, 3, 1),
      ).map(soberDay),
      birthday: { month: 2, day: 29 },
    });

    expect(
      pointsOf("alcohol-free-periods", lateFebruary, BIRTHDAY_WEEK),
    ).toEqual([]);
    expect(
      pointsOf("alcohol-free-periods", lastWeekOfFebruary, BIRTHDAY_WEEK),
    ).toEqual([["2026-03-01", 1]]);
    expect(
      pointsOf("alcohol-free-periods", lastWeekOfFebruary, {
        period: "week",
        around: "02-29",
      }),
    ).toEqual([]);
  });

  it("takes 29 February itself in a leap year", () => {
    const leapWeek = historyWith({
      days: calendarDateRange(
        unsafeCalendarDate(2024, 2, 26),
        unsafeCalendarDate(2024, 3, 3),
      ).map(soberDay),
      birthday: { month: 2, day: 29 },
    });
    const weekBefore = historyWith({
      days: calendarDateRange(
        unsafeCalendarDate(2024, 2, 19),
        unsafeCalendarDate(2024, 2, 25),
      ).map(soberDay),
      birthday: { month: 2, day: 29 },
    });

    expect(pointsOf("alcohol-free-periods", leapWeek, BIRTHDAY_WEEK)).toEqual([
      ["2024-03-03", 1],
    ]);
    expect(pointsOf("alcohol-free-periods", weekBefore, BIRTHDAY_WEEK)).toEqual(
      [],
    );
  });
});

describe("water-days", () => {
  it("counts the days with 2 litres of water, or the litres of the file", () => {
    expect(pointsOf("water-days", HISTORY)).toEqual([["2026-11-16", 1]]);
    expect(pointsOf("water-days", HISTORY, { minLitres: 1.5 })).toEqual([
      ["2026-11-16", 1],
      ["2026-11-17", 2],
    ]);
  });
});
