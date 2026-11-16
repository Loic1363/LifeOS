import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "./day-log.js";
import {
  alcoholicDrinkInstants,
  fallbackDrinkInstant,
  lastDrinkDay,
} from "./drink-instants.js";
import type { DrinkServing } from "./drink-serving.js";
import { NO_DRINK_TIMES } from "./drink-times.js";
import type { Outing } from "./outing.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const END_OF_FRIDAY = new Date("2026-11-13T23:00:00Z");

const BEERS: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 3,
  abvPercent: 5,
};
const WINE: DrinkServing = {
  type: "wine",
  sizeMl: 125,
  quantity: 1,
  abvPercent: 12,
};
const WATER: DrinkServing = {
  type: "water",
  sizeMl: 250,
  quantity: 6,
  abvPercent: null,
};

function outing(startMinute: number | null, endMinute: number | null): Outing {
  return { description: "Concert", startMinute, endMinute, people: [] };
}

function day(overrides: Partial<DayLog>, date: CalendarDate = FRIDAY): DayLog {
  return { ...emptyDayLog(date), ...overrides };
}

describe("fallbackDrinkInstant", () => {
  it("is the end of the outing when the day has one with an end", () => {
    const evening = outing(19 * 60 + 30, 23 * 60 + 45);

    expect(fallbackDrinkInstant(day({ outings: [evening] }))).toEqual(
      new Date("2026-11-13T22:45:00Z"),
    );
  });

  it("lands on the next calendar day when the outing ends after midnight", () => {
    const night = outing(21 * 60, 24 * 60 + 90);

    expect(fallbackDrinkInstant(day({ outings: [night] }))).toEqual(
      new Date("2026-11-14T00:30:00Z"),
    );
  });

  it("is the latest end among the outings of the day, whatever their order", () => {
    const shopping = outing(13 * 60, 16 * 60);
    const dinner = outing(19 * 60, 22 * 60 + 15);
    const untimed = outing(null, null);

    expect(
      fallbackDrinkInstant(day({ outings: [dinner, shopping, untimed] })),
    ).toEqual(new Date("2026-11-13T21:15:00Z"));
    expect(fallbackDrinkInstant(day({ outings: [shopping, dinner] }))).toEqual(
      new Date("2026-11-13T21:15:00Z"),
    );
  });

  it("prefers an outing ending after midnight to a later start that ends the same day", () => {
    const night = outing(18 * 60, 24 * 60 + 30);
    const late = outing(21 * 60, 23 * 60);

    expect(fallbackDrinkInstant(day({ outings: [night, late] }))).toEqual(
      new Date("2026-11-13T23:30:00Z"),
    );
  });

  it("is the end of an outing that starts before five, on the next calendar date", () => {
    const dinner = outing(19 * 60, 23 * 60 + 45);
    const club = outing(60, 3 * 60 + 30);

    expect(fallbackDrinkInstant(day({ outings: [club, dinner] }))).toEqual(
      new Date("2026-11-14T02:30:00Z"),
    );
  });

  it("is the end of the day, 24:00 in Brussels, without an outing", () => {
    expect(fallbackDrinkInstant(day({}))).toEqual(END_OF_FRIDAY);
  });

  it("is the end of the day when no outing has an end time", () => {
    expect(
      fallbackDrinkInstant(day({ outings: [outing(20 * 60, null)] })),
    ).toEqual(END_OF_FRIDAY);
    expect(
      fallbackDrinkInstant(day({ outings: [outing(null, null)] })),
    ).toEqual(END_OF_FRIDAY);
  });

  it("follows the daylight-saving changes of March and October", () => {
    expect(
      fallbackDrinkInstant(day({}, unsafeCalendarDate(2026, 3, 28))),
    ).toEqual(new Date("2026-03-28T23:00:00Z"));
    expect(
      fallbackDrinkInstant(day({}, unsafeCalendarDate(2026, 3, 29))),
    ).toEqual(new Date("2026-03-29T22:00:00Z"));
    expect(
      fallbackDrinkInstant(day({}, unsafeCalendarDate(2026, 10, 24))),
    ).toEqual(new Date("2026-10-24T22:00:00Z"));
    expect(
      fallbackDrinkInstant(day({}, unsafeCalendarDate(2026, 10, 25))),
    ).toEqual(new Date("2026-10-25T23:00:00Z"));
  });

  it("places an outing ending in the repeated hour of October on its first pass", () => {
    const night = outing(22 * 60, 24 * 60 + 150);
    const saturday = unsafeCalendarDate(2026, 10, 24);

    const fallback = fallbackDrinkInstant(day({ outings: [night] }, saturday));

    expect([
      new Date("2026-10-25T00:30:00Z").getTime(),
      new Date("2026-10-25T01:30:00Z").getTime(),
    ]).toContain(fallback.getTime());
  });
});

describe("alcoholicDrinkInstants", () => {
  it("is empty for a day without alcohol", () => {
    expect(alcoholicDrinkInstants(day({}))).toEqual([]);
    expect(alcoholicDrinkInstants(day({ drinks: [WATER] }))).toEqual([]);
  });

  it("is the fallback, once, for drinks without a recorded time", () => {
    expect(alcoholicDrinkInstants(day({ drinks: [BEERS, WINE] }))).toEqual([
      END_OF_FRIDAY,
    ]);
  });

  it("is the recorded times when every type has one", () => {
    const beerTimes = [
      new Date("2026-11-13T15:28:00Z"),
      new Date("2026-11-13T17:00:00Z"),
      new Date("2026-11-13T18:10:00Z"),
    ];
    const wineTimes = [new Date("2026-11-13T19:00:00Z")];

    expect(
      alcoholicDrinkInstants(
        day({
          drinks: [BEERS, WINE],
          drinkTimes: { ...NO_DRINK_TIMES, beer: beerTimes, wine: wineTimes },
        }),
      ),
    ).toEqual([...beerTimes, ...wineTimes]);
  });

  it("adds no fallback for the unrecorded drinks of a type that has a time", () => {
    const lastBeer = new Date("2026-11-13T21:30:00Z");

    expect(
      alcoholicDrinkInstants(
        day({
          drinks: [BEERS],
          drinkTimes: { ...NO_DRINK_TIMES, beer: [lastBeer] },
        }),
      ),
    ).toEqual([lastBeer]);
  });

  it("adds the fallback for another type that has no time", () => {
    const lastBeer = new Date("2026-11-13T21:30:00Z");

    expect(
      alcoholicDrinkInstants(
        day({
          drinks: [BEERS, WINE],
          drinkTimes: { ...NO_DRINK_TIMES, beer: [lastBeer] },
        }),
      ),
    ).toEqual([lastBeer, END_OF_FRIDAY]);
  });
});

describe("lastDrinkDay", () => {
  const THURSDAY = unsafeCalendarDate(2026, 11, 12);
  const SATURDAY_NOON = new Date("2026-11-14T11:00:00Z");

  function drinkingDay(date: CalendarDate, beerTimes: readonly string[]) {
    return day(
      {
        drinks: [BEERS],
        drinkTimes: {
          ...NO_DRINK_TIMES,
          beer: beerTimes.map((time) => new Date(time)),
        },
      },
      date,
    );
  }

  it("is nothing without an alcoholic drink", () => {
    expect(lastDrinkDay([], SATURDAY_NOON)).toBeNull();
    expect(lastDrinkDay([day({ drinks: [WATER] })], SATURDAY_NOON)).toBeNull();
  });

  it("is the log day that holds the latest drink, whatever the order of the days", () => {
    const thursday = drinkingDay(THURSDAY, ["2026-11-12T19:00:00Z"]);
    const friday = drinkingDay(FRIDAY, ["2026-11-13T18:00:00Z"]);

    expect(lastDrinkDay([thursday, friday], SATURDAY_NOON)).toEqual(FRIDAY);
    expect(lastDrinkDay([friday, thursday], SATURDAY_NOON)).toEqual(FRIDAY);
  });

  it("is the log day, not the calendar date, of a drink after midnight", () => {
    const thursdayNight = drinkingDay(THURSDAY, ["2026-11-13T01:30:00Z"]);

    expect(lastDrinkDay([thursdayNight], SATURDAY_NOON)).toEqual(THURSDAY);
  });

  it("counts a drink without a time at its fallback instant", () => {
    const thursday = drinkingDay(THURSDAY, ["2026-11-12T22:30:00Z"]);
    const fridayUntimed = day({ drinks: [WINE] });

    expect(lastDrinkDay([thursday, fridayUntimed], SATURDAY_NOON)).toEqual(
      FRIDAY,
    );
  });

  it("is the later log day when two fallback instants are still ahead", () => {
    const duringFriday = new Date("2026-11-13T12:00:00Z");
    const thursdayLateOuting = day(
      { drinks: [WINE], outings: [outing(23 * 60, 24 * 60 + 20 * 60)] },
      THURSDAY,
    );
    const fridayUntimed = day({ drinks: [WINE] });

    expect(
      lastDrinkDay([fridayUntimed, thursdayLateOuting], duringFriday),
    ).toEqual(FRIDAY);
  });
});
