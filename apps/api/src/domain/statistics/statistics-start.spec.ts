import { describe, expect, it } from "vitest";
import { TUESDAY_15_DECEMBER } from "../../../test/statistics-series.js";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  STATISTICS_EARLIEST_DATE,
  type StartSources,
  checkedStart,
  statisticsStart,
} from "./statistics-start.js";

function ago(days: number): CalendarDate {
  return addDays(TUESDAY_15_DECEMBER, -days);
}

function startOf(parts: Partial<StartSources> = {}) {
  return statisticsStart({
    today: TUESDAY_15_DECEMBER,
    chosen: null,
    enteredDays: [],
    garminDays: [],
    ...parts,
  });
}

describe("statisticsStart", () => {
  it("is the first day with a manual entry, whatever Garmin holds", () => {
    const start = startOf({
      enteredDays: [ago(3), ago(20), ago(8)],
      garminDays: [ago(400)],
    });

    expect(start).toEqual({
      chosen: null,
      firstDay: ago(20),
      from: ago(20),
    });
  });

  it("is the chosen date, before or after the first entry", () => {
    for (const chosen of [ago(5), ago(90)]) {
      expect(startOf({ chosen, enteredDays: [ago(20)] })).toEqual({
        chosen,
        firstDay: ago(20),
        from: chosen,
      });
    }
  });

  it("falls back to the first Garmin day, then to today", () => {
    expect(startOf({ garminDays: [ago(2), ago(60)] }).from).toEqual(ago(60));
    expect(startOf()).toEqual({
      chosen: null,
      firstDay: null,
      from: TUESDAY_15_DECEMBER,
    });
  });

  it("never falls after today", () => {
    expect(startOf({ enteredDays: [ago(-2)] }).from).toEqual(
      TUESDAY_15_DECEMBER,
    );
    expect(startOf({ chosen: ago(-1) }).from).toEqual(TUESDAY_15_DECEMBER);
  });
});

describe("checkedStart", () => {
  it("accepts every day from 2000 to today", () => {
    for (const date of [STATISTICS_EARLIEST_DATE, TUESDAY_15_DECEMBER]) {
      expect(checkedStart(date, TUESDAY_15_DECEMBER)).toEqual({
        ok: true,
        value: date,
      });
    }
  });

  it("refuses tomorrow and the last century", () => {
    for (const date of [ago(-1), unsafeCalendarDate(1999, 12, 31)]) {
      expect(checkedStart(date, TUESDAY_15_DECEMBER).ok).toBe(false);
    }
  });
});
