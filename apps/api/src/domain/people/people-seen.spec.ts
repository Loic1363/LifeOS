import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../day/day-log.js";
import { peopleSeen, peopleSeenWindowEndingOn } from "./people-seen.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const WINDOW = peopleSeenWindowEndingOn(SUNDAY);

function dayWith(date: CalendarDate, ...outings: string[][]): DayLog {
  return {
    ...emptyDayLog(date),
    outings: outings.map((people, index) => ({
      description: `Outing ${String(index)}`,
      startMinute: null,
      endMinute: null,
      people,
    })),
  };
}

describe("peopleSeenWindowEndingOn", () => {
  it("covers the thirty days that end on the date", () => {
    expect(formatCalendarDate(WINDOW.from)).toBe("2026-10-17");
    expect(formatCalendarDate(WINDOW.to)).toBe("2026-11-15");
  });
});

describe("peopleSeen", () => {
  it("is nobody without an outing or without people", () => {
    expect(peopleSeen([], WINDOW)).toEqual([]);
    expect(peopleSeen([dayWith(SUNDAY, [])], WINDOW)).toEqual([]);
  });

  it("counts the outings of each person, most seen first", () => {
    expect(
      peopleSeen(
        [
          dayWith(SUNDAY, ["Sarah", "Romain"]),
          dayWith(addDays(SUNDAY, -3), ["Romain"]),
          dayWith(addDays(SUNDAY, -9), ["Romain", "Thomas"]),
        ],
        WINDOW,
      ),
    ).toEqual([
      { name: "Romain", outings: 3 },
      { name: "Sarah", outings: 1 },
      { name: "Thomas", outings: 1 },
    ]);
  });

  it("counts two outings of the same day twice", () => {
    expect(
      peopleSeen([dayWith(SUNDAY, ["Romain"], ["Romain", "Sarah"])], WINDOW),
    ).toEqual([
      { name: "Romain", outings: 2 },
      { name: "Sarah", outings: 1 },
    ]);
  });

  it("orders people seen as often by name, whatever the case or the accents", () => {
    expect(
      peopleSeen([dayWith(SUNDAY, ["Zoé", "émile", "Anne"])], WINDOW).map(
        (person) => person.name,
      ),
    ).toEqual(["Anne", "émile", "Zoé"]);
  });

  it("counts a name once whatever its spelling, keeping the first one met", () => {
    expect(
      peopleSeen(
        [dayWith(addDays(SUNDAY, -1), ["Zoé"]), dayWith(SUNDAY, ["zoe"])],
        WINDOW,
      ),
    ).toEqual([{ name: "Zoé", outings: 2 }]);
  });

  it("leaves out the outings before and after the window", () => {
    expect(
      peopleSeen(
        [
          dayWith(addDays(WINDOW.from, -1), ["Romain"]),
          dayWith(WINDOW.from, ["Sarah"]),
          dayWith(WINDOW.to, ["Sarah"]),
          dayWith(addDays(WINDOW.to, 1), ["Romain"]),
        ],
        WINDOW,
      ),
    ).toEqual([{ name: "Sarah", outings: 2 }]);
  });
});
