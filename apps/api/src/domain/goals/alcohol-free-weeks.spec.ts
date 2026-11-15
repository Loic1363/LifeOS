import { describe, expect, it } from "vitest";
import { drinkingDay, soberDay } from "../../../test/score-days.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { emptyDayLog } from "../day/day-log.js";
import {
  ALCOHOL_FREE_WEEKS_LOOKBACK,
  alcoholFreeWeeksInARow,
  isAlcoholFreeWeek,
} from "./alcohol-free-weeks.js";

const WEEK_46 = { year: 2026, week: 46 };
const MONDAY_OF_WEEK_46 = unsafeCalendarDate(2026, 11, 9);

function mondayWeeksBefore(weeks: number) {
  return addDays(MONDAY_OF_WEEK_46, -7 * weeks);
}

describe("isAlcoholFreeWeek", () => {
  it("needs at least one logged day", () => {
    expect(isAlcoholFreeWeek([])).toBe(false);
    expect(isAlcoholFreeWeek([emptyDayLog(MONDAY_OF_WEEK_46)])).toBe(false);
    expect(isAlcoholFreeWeek([soberDay(MONDAY_OF_WEEK_46)])).toBe(true);
  });

  it("ends with the first alcoholic drink", () => {
    expect(
      isAlcoholFreeWeek([
        soberDay(MONDAY_OF_WEEK_46),
        drinkingDay(addDays(MONDAY_OF_WEEK_46, 3)),
      ]),
    ).toBe(false);
  });

  it("stays alcohol-free with soda, water and coffee", () => {
    expect(
      isAlcoholFreeWeek([
        {
          ...emptyDayLog(MONDAY_OF_WEEK_46),
          drinks: [
            { type: "soda", sizeMl: 330, quantity: 2, abvPercent: null },
            { type: "coffee", sizeMl: null, quantity: 3, abvPercent: null },
          ],
        },
      ]),
    ).toBe(true);
  });
});

describe("alcoholFreeWeeksInARow", () => {
  it("is 0 for a week with a drink and for a week without a logged day", () => {
    expect(
      alcoholFreeWeeksInARow([drinkingDay(MONDAY_OF_WEEK_46)], WEEK_46),
    ).toBe(0);
    expect(alcoholFreeWeeksInARow([], WEEK_46)).toBe(0);
  });

  it("is 1 for an alcohol-free week after a week with a drink", () => {
    expect(
      alcoholFreeWeeksInARow(
        [drinkingDay(mondayWeeksBefore(1)), soberDay(MONDAY_OF_WEEK_46)],
        WEEK_46,
      ),
    ).toBe(1);
  });

  it("counts back to the week of the last drink", () => {
    expect(
      alcoholFreeWeeksInARow(
        [
          drinkingDay(mondayWeeksBefore(3)),
          soberDay(mondayWeeksBefore(2)),
          soberDay(addDays(mondayWeeksBefore(1), 6)),
          soberDay(MONDAY_OF_WEEK_46),
        ],
        WEEK_46,
      ),
    ).toBe(3);
  });

  it("stops at a week without any logged day", () => {
    expect(
      alcoholFreeWeeksInARow(
        [
          soberDay(mondayWeeksBefore(3)),
          soberDay(mondayWeeksBefore(1)),
          soberDay(MONDAY_OF_WEEK_46),
        ],
        WEEK_46,
      ),
    ).toBe(2);
  });

  it("ignores the weeks after the one asked for", () => {
    expect(
      alcoholFreeWeeksInARow(
        [
          soberDay(MONDAY_OF_WEEK_46),
          drinkingDay(addDays(MONDAY_OF_WEEK_46, 7)),
        ],
        WEEK_46,
      ),
    ).toBe(1);
  });

  it("looks back 52 weeks at most", () => {
    const days = Array.from({ length: 60 }, (_, weeks) =>
      soberDay(mondayWeeksBefore(weeks)),
    );

    expect(ALCOHOL_FREE_WEEKS_LOOKBACK).toBe(52);
    expect(alcoholFreeWeeksInARow(days, WEEK_46)).toBe(53);
  });
});
