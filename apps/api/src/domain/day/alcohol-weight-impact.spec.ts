import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import {
  EARLIER_WEIGH_IN_MAX_DAYS,
  PROJECTION_MINIMUM_LOGGED_DAYS,
  PROJECTION_WINDOW_DAYS,
  alcoholWeightImpact,
  daysInNextMonth,
  weightImpactStart,
} from "./alcohol-weight-impact.js";
import { type DayLog, emptyDayLog } from "./day-log.js";
import type { DrinkServing } from "./drink-serving.js";

function date(text: string): CalendarDate {
  const result = parseCalendarDate(text);
  if (!result.ok) {
    throw new Error(`${text} is not a date`);
  }
  return result.value;
}

const BEER: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 1,
  abvPercent: 5,
};
const ALCOHOL_FREE_BEER: DrinkServing = { ...BEER, abvPercent: 0 };
const SODA: DrinkServing = {
  type: "soda",
  sizeMl: 330,
  quantity: 1,
  abvPercent: null,
};

function beers(quantity: number): readonly DrinkServing[] {
  return [{ ...BEER, quantity }];
}

function drinksOn(text: string, drinks: readonly DrinkServing[]): DayLog {
  return { ...emptyDayLog(date(text)), drinks };
}

function weighIn(text: string, weightKg: number): DayLog {
  return { ...emptyDayLog(date(text)), weightKg };
}

function moodOn(day: CalendarDate): DayLog {
  return { ...emptyDayLog(day), mood: 4 };
}

function loggedDaysEndingOn(text: string, count: number): DayLog[] {
  return Array.from({ length: count }, (_, index) =>
    moodOn(addDays(date(text), -index)),
  );
}

const TODAY = date("2026-11-13");

describe("the alcohol of the month in body weight", () => {
  it("converts the alcoholic energy of the month so far, to one decimal", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        drinksOn("2026-11-01", beers(4)),
        drinksOn("2026-11-07", beers(4)),
        drinksOn("2026-11-13", beers(3)),
      ],
    });
    expect(impact.monthKg).toBe(0.3);
  });

  it("leaves out the previous month, the days after the day, and drinks without alcohol", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        drinksOn("2026-10-31", beers(40)),
        drinksOn("2026-11-01", beers(4)),
        drinksOn("2026-11-05", [ALCOHOL_FREE_BEER, SODA]),
        drinksOn("2026-11-14", beers(40)),
      ],
    });
    expect(impact.monthKg).toBe(0.1);
  });

  it("is zero in a month with no alcohol, and the weight change is the same without it", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        weighIn("2026-11-02", 90),
        drinksOn("2026-11-05", [SODA]),
        weighIn("2026-11-12", 89.1),
      ],
    });
    expect(impact.monthKg).toBe(0);
    expect(impact.withoutAlcohol).toEqual({
      actualChangeKg: -0.9,
      withoutAlcoholChangeKg: -0.9,
    });
  });

  it("counts the first day of a month alone", () => {
    const impact = alcoholWeightImpact({
      date: date("2026-12-01"),
      days: [
        drinksOn("2026-11-30", beers(20)),
        drinksOn("2026-12-01", beers(4)),
      ],
    });
    expect(impact.monthKg).toBe(0.1);
  });
});

describe("the weight change of the month without alcohol", () => {
  const MONTH_DRINKS = [
    drinksOn("2026-11-01", beers(4)),
    drinksOn("2026-11-07", beers(4)),
    drinksOn("2026-11-13", beers(3)),
  ];

  it("runs from the first weigh-in of the month to the latest", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        ...MONTH_DRINKS,
        weighIn("2026-11-02", 90),
        weighIn("2026-11-08", 89.6),
        weighIn("2026-11-12", 89.1),
      ],
    });
    expect(impact.withoutAlcohol).toEqual({
      actualChangeKg: -0.9,
      withoutAlcoholChangeKg: -1.2,
    });
  });

  it("prefers the first weigh-in of the month to an earlier one", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        weighIn("2026-10-30", 95),
        weighIn("2026-11-02", 90),
        weighIn("2026-11-12", 89.1),
      ],
    });
    expect(impact.withoutAlcohol?.actualChangeKg).toBe(-0.9);
  });

  it("starts from the last weigh-in before the month when the month has a single one", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        ...MONTH_DRINKS,
        weighIn("2026-10-10", 93),
        weighIn("2026-10-20", 90),
        weighIn("2026-11-12", 89.1),
      ],
    });
    expect(impact.withoutAlcohol).toEqual({
      actualChangeKg: -0.9,
      withoutAlcoholChangeKg: -1.2,
    });
  });

  it("accepts an earlier weigh-in 30 days before the first of the month, not 31", () => {
    expect(EARLIER_WEIGH_IN_MAX_DAYS).toBe(30);
    const latest = weighIn("2026-11-12", 89.1);
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [weighIn("2026-10-02", 90), latest],
      }).withoutAlcohol?.actualChangeKg,
    ).toBe(-0.9);
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [weighIn("2026-10-01", 90), latest],
      }).withoutAlcohol,
    ).toBeNull();
  });

  it("is absent with a single weigh-in, or without a weigh-in in the month", () => {
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [...MONTH_DRINKS, weighIn("2026-11-12", 89.1)],
      }).withoutAlcohol,
    ).toBeNull();
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [
          ...MONTH_DRINKS,
          weighIn("2026-10-20", 90),
          weighIn("2026-10-28", 89.5),
        ],
      }).withoutAlcohol,
    ).toBeNull();
    expect(
      alcoholWeightImpact({ date: TODAY, days: MONTH_DRINKS }).withoutAlcohol,
    ).toBeNull();
  });

  it("reaches into December from January", () => {
    const impact = alcoholWeightImpact({
      date: date("2027-01-10"),
      days: [weighIn("2026-12-28", 88), weighIn("2027-01-09", 88.4)],
    });
    expect(impact.withoutAlcohol?.actualChangeKg).toBe(0.4);
  });

  it("rounds both figures before subtracting, so that the shown numbers add up", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        drinksOn("2026-11-03", beers(12)),
        weighIn("2026-11-02", 90),
        weighIn("2026-11-12", 89.06),
      ],
    });
    expect(impact.monthKg).toBe(0.3);
    expect(impact.withoutAlcohol).toEqual({
      actualChangeKg: -0.9,
      withoutAlcoholChangeKg: -1.2,
    });
  });
});

describe("the projection for next month", () => {
  it("multiplies the daily alcoholic energy of the last 28 days by the days of next month", () => {
    expect(PROJECTION_WINDOW_DAYS).toBe(28);
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        ...loggedDaysEndingOn("2026-11-12", 27),
        drinksOn("2026-11-13", beers(14)),
      ],
    });
    expect(impact.nextMonth).toEqual({ kg: 0.4, days: 31 });
  });

  it("divides by the logged days, not by 28", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        ...loggedDaysEndingOn("2026-11-12", 6),
        drinksOn("2026-11-13", beers(7)),
      ],
    });
    expect(impact.nextMonth).toEqual({ kg: 0.9, days: 31 });
  });

  it("is absent with fewer than 7 logged days in the last 28", () => {
    expect(PROJECTION_MINIMUM_LOGGED_DAYS).toBe(7);
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: [
        ...loggedDaysEndingOn("2026-11-12", 5),
        drinksOn("2026-11-13", beers(7)),
        drinksOn("2026-10-16", beers(7)),
        emptyDayLog(date("2026-11-01")),
      ],
    });
    expect(impact.nextMonth).toBeNull();
  });

  it("counts the day 27 days earlier and leaves out the day before it", () => {
    const logged = loggedDaysEndingOn("2026-11-13", 7);
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [...logged, drinksOn("2026-10-17", beers(8))],
      }).nextMonth?.kg,
    ).toBe(0.9);
    expect(
      alcoholWeightImpact({
        date: TODAY,
        days: [...logged, drinksOn("2026-10-16", beers(8))],
      }).nextMonth?.kg,
    ).toBe(0);
  });

  it("is zero when the logged days hold no alcohol", () => {
    const impact = alcoholWeightImpact({
      date: TODAY,
      days: loggedDaysEndingOn("2026-11-13", 10),
    });
    expect(impact.nextMonth).toEqual({ kg: 0, days: 31 });
  });

  it("uses the length of the month that follows, across years and leap years", () => {
    expect(daysInNextMonth(date("2026-11-13"))).toBe(31);
    expect(daysInNextMonth(date("2026-12-31"))).toBe(31);
    expect(daysInNextMonth(date("2027-01-15"))).toBe(28);
    expect(daysInNextMonth(date("2028-01-15"))).toBe(29);
    expect(daysInNextMonth(date("2026-03-31"))).toBe(30);
    const impact = alcoholWeightImpact({
      date: date("2027-01-15"),
      days: [
        ...loggedDaysEndingOn("2027-01-14", 27),
        drinksOn("2027-01-15", beers(14)),
      ],
    });
    expect(impact.nextMonth).toEqual({ kg: 0.4, days: 28 });
  });
});

describe("the days needed for the impact on weight", () => {
  it("start 30 days before the first of the month", () => {
    expect(formatCalendarDate(weightImpactStart(TODAY))).toBe("2026-10-02");
    expect(formatCalendarDate(weightImpactStart(date("2026-03-01")))).toBe(
      "2026-01-30",
    );
    expect(formatCalendarDate(weightImpactStart(date("2027-01-10")))).toBe(
      "2026-12-02",
    );
  });
});
