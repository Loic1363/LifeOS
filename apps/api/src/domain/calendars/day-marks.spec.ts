import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import { dayMarksBetween, dayOffDatesBetween } from "./day-marks.js";
import type { CalendarEvent } from "./event.js";
import { publicDaysBetween } from "./public-days.js";

const FROM = unsafeCalendarDate(2026, 12, 20);
const TO = unsafeCalendarDate(2026, 12, 31);

function event(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: 1,
    calendarId: 1,
    title: "Leave",
    notes: null,
    allDay: true,
    dayOff: true,
    startDate: unsafeCalendarDate(2026, 12, 21),
    startMinute: null,
    endDate: unsafeCalendarDate(2026, 12, 22),
    endMinute: null,
    recurrence: null,
    ...overrides,
  };
}

function log(day: number, overrides: Partial<DayLog> = {}): DayLog {
  return {
    ...emptyDayLog(unsafeCalendarDate(2026, 12, day)),
    ...overrides,
  };
}

const textOf = (dates: ReadonlySet<string>): readonly string[] =>
  [...dates].sort();

describe("dayOffDatesBetween", () => {
  it("covers every day of an event marked as a day off", () => {
    expect(textOf(dayOffDatesBetween([event()], FROM, TO))).toEqual([
      "2026-12-21",
      "2026-12-22",
    ]);
  });

  it("ignores the events that are not a day off", () => {
    expect(
      textOf(dayOffDatesBetween([event({ dayOff: false })], FROM, TO)),
    ).toEqual([]);
  });

  it("repeats with its series and stays inside the range", () => {
    const weekly = event({
      startDate: unsafeCalendarDate(2026, 12, 4),
      endDate: unsafeCalendarDate(2026, 12, 4),
      recurrence: { frequency: "weekly", interval: 1, until: null },
    });
    expect(textOf(dayOffDatesBetween([weekly], FROM, TO))).toEqual([
      "2026-12-25",
    ]);
    const across = event({
      startDate: unsafeCalendarDate(2026, 12, 18),
      endDate: unsafeCalendarDate(2026, 12, 21),
    });
    expect(textOf(dayOffDatesBetween([across], FROM, TO))).toEqual([
      "2026-12-20",
      "2026-12-21",
    ]);
  });
});

describe("dayMarksBetween", () => {
  const marks = dayMarksBetween({
    from: FROM,
    to: TO,
    publicDays: publicDaysBetween("BE", FROM, TO),
    events: [event()],
    dayLogs: [
      log(20, {
        outings: [
          {
            description: "Dinner",
            startMinute: null,
            endMinute: null,
            people: [],
          },
        ],
      }),
      log(23, {
        drinks: [
          { type: "beer", sizeMl: 330, quantity: 3, abvPercent: 5 },
          { type: "water", sizeMl: 500, quantity: 2, abvPercent: null },
        ],
      }),
      log(26, {
        drinks: [{ type: "soda", sizeMl: 330, quantity: 1, abvPercent: null }],
      }),
    ],
  });
  const byDate = new Map(
    marks.map((mark) => [formatCalendarDate(mark.date), mark]),
  );

  it("keeps only the days with a reason", () => {
    expect([...byDate.keys()]).toEqual([
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-31",
    ]);
  });

  it("gives each reason of a day", () => {
    expect(byDate.get("2026-12-20")).toMatchObject({
      publicDays: [],
      dayOff: false,
      outings: 1,
      alcoholicDrinks: 0,
    });
    expect(byDate.get("2026-12-21")).toMatchObject({ dayOff: true });
    expect(byDate.get("2026-12-23")).toMatchObject({ alcoholicDrinks: 3 });
    expect(
      byDate.get("2026-12-24")?.publicDays.map(({ key, kind }) => [key, kind]),
    ).toEqual([["christmas-eve", "eve"]]);
    expect(
      byDate.get("2026-12-25")?.publicDays.map(({ key, kind }) => [key, kind]),
    ).toEqual([["christmas-day", "holiday"]]);
  });

  it("does not count a drink without alcohol", () => {
    expect(byDate.has("2026-12-26")).toBe(false);
  });
});
