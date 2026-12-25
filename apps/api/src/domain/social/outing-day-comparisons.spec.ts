import { describe, expect, it } from "vitest";
import { drinkingDay, outingDay, soberDay } from "../../../test/score-days.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import {
  LEAST_COMPARED_NIGHTS,
  drinksOnOutingDays,
  logDayBefore,
  sleepAfterOutings,
} from "./outing-day-comparisons.js";
import { periodEndingOn } from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);
const LAST_90_DAYS = periodEndingOn(FRIDAY, 90);

function daysAgo(days: number): CalendarDate {
  return addDays(FRIDAY, -days);
}

function night(date: CalendarDate, score: number | null) {
  return { date, score };
}

function outingAndDrinks(date: CalendarDate, quantity: number): DayLog {
  return { ...outingDay(date), drinks: drinkingDay(date, quantity).drinks };
}

describe("the night after an outing", () => {
  it("is the night dated the day after the log day of the outing", () => {
    expect(logDayBefore(FRIDAY)).toEqual(daysAgo(1));

    const comparison = sleepAfterOutings(
      [outingDay(daysAgo(1)), soberDay(daysAgo(2))],
      [night(FRIDAY, 60), night(daysAgo(1), 80)],
      LAST_90_DAYS,
    );

    expect(comparison.outingDays).toEqual({ count: 1, average: 60 });
    expect(comparison.otherDays).toEqual({ count: 1, average: 80 });
    expect(comparison.difference).toBe(-20);
  });

  it("leaves out nights after a day not logged, nights without a score and nights outside the period", () => {
    const comparison = sleepAfterOutings(
      [outingDay(daysAgo(91)), emptyDayLog(daysAgo(4)), soberDay(daysAgo(6))],
      [
        night(daysAgo(90), 50),
        night(daysAgo(3), 70),
        night(daysAgo(5), null),
        night(daysAgo(10), 90),
      ],
      LAST_90_DAYS,
    );

    expect(comparison.outingDays.count).toBe(0);
    expect(comparison.otherDays.count).toBe(0);
    expect(comparison.difference).toBeNull();
    expect(comparison.enough).toBe(false);
  });

  it("needs five nights in each group", () => {
    const build = (outings: number, others: number) => {
      const days: DayLog[] = [];
      const nights = [];
      for (let index = 0; index < outings + others; index += 1) {
        const day = daysAgo(2 * index + 1);
        days.push(index < outings ? outingDay(day) : soberDay(day));
        nights.push(night(addDays(day, 1), 70));
      }
      return sleepAfterOutings(days, nights, LAST_90_DAYS);
    };

    expect(LEAST_COMPARED_NIGHTS).toBe(5);
    expect(build(5, 5).enough).toBe(true);
    expect(build(4, 9).enough).toBe(false);
    expect(build(9, 4).enough).toBe(false);
  });

  it("is empty without sleep or outings", () => {
    expect(sleepAfterOutings([], [], LAST_90_DAYS)).toEqual({
      period: LAST_90_DAYS,
      outingDays: { count: 0, average: null },
      otherDays: { count: 0, average: null },
      difference: null,
      enough: false,
    });
  });
});

describe("drinksOnOutingDays", () => {
  it("averages the alcoholic drinks of logged days with and without an outing", () => {
    const comparison = drinksOnOutingDays(
      [
        outingAndDrinks(daysAgo(1), 4),
        outingDay(daysAgo(2)),
        drinkingDay(daysAgo(3), 1),
        soberDay(daysAgo(4)),
        emptyDayLog(daysAgo(5)),
        drinkingDay(daysAgo(120), 9),
      ],
      LAST_90_DAYS,
    );

    expect(comparison.outingDays).toEqual({ count: 2, average: 2 });
    expect(comparison.otherDays).toEqual({ count: 2, average: 0.5 });
    expect(comparison.difference).toBe(1.5);
  });

  it("has no averages without logged days", () => {
    expect(drinksOnOutingDays([], LAST_90_DAYS)).toMatchObject({
      outingDays: { count: 0, average: null },
      otherDays: { count: 0, average: null },
      difference: null,
    });
  });
});
