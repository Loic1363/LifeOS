import { describe, expect, it } from "vitest";
import {
  daysAgo,
  historyWith,
  pointsOf,
} from "../../../../../test/achievement-history.js";
import type { CalendarDate } from "../../../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../../../day/day-log.js";

function outingsOn(
  date: CalendarDate,
  ...people: readonly (readonly string[])[]
): DayLog {
  return {
    ...emptyDayLog(date),
    outings: people.map((names) => ({
      description: "Dinner",
      startMinute: null,
      endMinute: null,
      people: names,
    })),
  };
}

const HISTORY = historyWith({
  days: [
    outingsOn(daysAgo(40), ["Mathis"]),
    outingsOn(daysAgo(8), ["Mathis", "Élodie"], []),
    outingsOn(daysAgo(6), ["elodie", "Thibaut", "Ines"]),
    outingsOn(daysAgo(4), ["Mathis", "Mathis "]),
    outingsOn(daysAgo(1), []),
  ],
});

describe("outings", () => {
  it("counts the outings", () => {
    expect(pointsOf("outings", HISTORY).at(-1)).toEqual(["2026-11-16", 6]);
  });

  it("counts the outings with a minimum of people", () => {
    expect(pointsOf("outings", HISTORY, { minPeople: 3 })).toEqual([
      ["2026-11-11", 1],
    ]);
  });

  it("counts the outings on chosen days", () => {
    expect(pointsOf("outings", HISTORY, { holiday: "armistice-day" })).toEqual([
      ["2026-11-11", 1],
    ]);
    expect(
      pointsOf("outings", HISTORY, { weekday: "friday", dayOfMonth: 13 }),
    ).toEqual([["2026-11-13", 1]]);
  });
});

describe("people-seen", () => {
  it("counts each person on the day of the first outing together, whatever the spelling", () => {
    expect(pointsOf("people-seen", HISTORY)).toEqual([
      ["2026-10-08", 1],
      ["2026-11-09", 2],
      ["2026-11-11", 3],
      ["2026-11-11", 4],
    ]);
  });
});

describe("outings-in-a-period", () => {
  it("is the most outings in one week", () => {
    expect(
      pointsOf("outings-in-a-period", HISTORY, { period: "week" }),
    ).toEqual([
      ["2026-10-08", 1],
      ["2026-11-09", 2],
      ["2026-11-11", 3],
      ["2026-11-13", 4],
    ]);
  });

  it("is the most outings in one calendar month", () => {
    expect(
      pointsOf("outings-in-a-period", HISTORY, { period: "month" }).at(-1),
    ).toEqual(["2026-11-16", 5]);
  });
});

describe("outings-with-one-person", () => {
  it("is the most outings shared with the same person, once per outing", () => {
    expect(pointsOf("outings-with-one-person", HISTORY)).toEqual([
      ["2026-10-08", 1],
      ["2026-11-09", 2],
      ["2026-11-13", 3],
    ]);
  });
});
