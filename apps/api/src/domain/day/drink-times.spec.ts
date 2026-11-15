import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import type { DrinkServing } from "./drink-serving.js";
import {
  type DrinkTimes,
  NO_DRINK_TIMES,
  createDrinkTimes,
  hasDrinkTimes,
  isWithinLogDay,
  logDayWindow,
} from "./drink-times.js";

const FRIDAY = unsafeCalendarDate(2026, 11, 13);
const LATE_ON_SATURDAY = new Date("2026-11-14T20:00:00Z");

const BEER: DrinkServing = {
  type: "beer",
  sizeMl: 500,
  quantity: 1,
  abvPercent: 5,
};
const SMALL_BEER: DrinkServing = { ...BEER, sizeMl: 330 };
const WINE: DrinkServing = {
  type: "wine",
  sizeMl: 125,
  quantity: 1,
  abvPercent: 12,
};
const WATER: DrinkServing = {
  type: "water",
  sizeMl: 250,
  quantity: 4,
  abvPercent: null,
};

function times(overrides: Partial<DrinkTimes>): DrinkTimes {
  return { ...NO_DRINK_TIMES, ...overrides };
}

function created(
  draft: DrinkTimes,
  drinks: readonly DrinkServing[],
  now = LATE_ON_SATURDAY,
) {
  return createDrinkTimes(draft, { date: FRIDAY, drinks, now }, ["drinkTimes"]);
}

describe("logDayWindow", () => {
  it("runs from five in the morning to five the next morning, Brussels time", () => {
    expect(logDayWindow(FRIDAY)).toEqual({
      from: new Date("2026-11-13T04:00:00Z"),
      to: new Date("2026-11-14T04:00:00Z"),
    });
  });

  it("lasts 23 hours over the change of March", () => {
    const window = logDayWindow(unsafeCalendarDate(2026, 3, 28));

    expect(window).toEqual({
      from: new Date("2026-03-28T04:00:00Z"),
      to: new Date("2026-03-29T03:00:00Z"),
    });
  });

  it("lasts 25 hours over the change of October", () => {
    const window = logDayWindow(unsafeCalendarDate(2026, 10, 24));

    expect(window).toEqual({
      from: new Date("2026-10-24T03:00:00Z"),
      to: new Date("2026-10-25T04:00:00Z"),
    });
  });
});

describe("isWithinLogDay", () => {
  it.each([
    ["at five in the morning", "2026-11-13T04:00:00Z", true],
    ["in the evening", "2026-11-13T19:30:00Z", true],
    ["at half past one the next night", "2026-11-14T00:30:00Z", true],
    ["one second before five the next morning", "2026-11-14T03:59:59Z", true],
    ["at five the next morning", "2026-11-14T04:00:00Z", false],
    ["one second before five that morning", "2026-11-13T03:59:59Z", false],
  ])("places a drink %s", (_name, instant, expected) => {
    expect(isWithinLogDay(new Date(instant), FRIDAY)).toBe(expected);
  });
});

describe("createDrinkTimes", () => {
  it("keeps a day without times as it is", () => {
    expect(created(NO_DRINK_TIMES, [{ ...BEER, quantity: 3 }])).toEqual({
      ok: true,
      value: NO_DRINK_TIMES,
    });
  });

  it("puts the times of a type in order", () => {
    const result = created(
      times({
        beer: [
          new Date("2026-11-13T20:15:00Z"),
          new Date("2026-11-13T18:00:00Z"),
        ],
      }),
      [{ ...BEER, quantity: 2 }],
    );

    expect(result).toEqual({
      ok: true,
      value: times({
        beer: [
          new Date("2026-11-13T18:00:00Z"),
          new Date("2026-11-13T20:15:00Z"),
        ],
      }),
    });
  });

  it("keeps a beer of half past one at night on the log of the day before", () => {
    const result = created(
      times({ beer: [new Date("2026-11-14T00:30:00Z")] }),
      [BEER],
    );

    expect(result).toEqual({
      ok: true,
      value: times({ beer: [new Date("2026-11-14T00:30:00Z")] }),
    });
  });

  it("records no time for a stamp outside the window of the log, so the fallback applies", () => {
    const result = created(
      times({
        beer: [
          new Date("2026-11-13T03:59:00Z"),
          new Date("2026-11-13T18:00:00Z"),
          new Date("2026-11-14T04:00:00Z"),
          new Date("2026-11-14T09:00:00Z"),
        ],
      }),
      [{ ...BEER, quantity: 4 }],
    );

    expect(result).toEqual({
      ok: true,
      value: times({ beer: [new Date("2026-11-13T18:00:00Z")] }),
    });
  });

  it("caps a time ahead of the clock at the clock", () => {
    const now = new Date("2026-11-13T18:00:00Z");
    const result = created(
      times({ beer: [new Date("2026-11-13T18:00:30Z")] }),
      [BEER],
      now,
    );

    expect(result).toEqual({ ok: true, value: times({ beer: [now] }) });
  });

  it("drops a capped time that falls before the log day", () => {
    const beforeTheLogDay = new Date("2026-11-13T03:59:30Z");
    const result = created(
      times({ beer: [new Date("2026-11-13T04:00:10Z")] }),
      [BEER],
      beforeTheLogDay,
    );

    expect(result).toEqual({ ok: true, value: NO_DRINK_TIMES });
  });

  it("counts the drinks of a type over all its sizes", () => {
    const result = created(
      times({
        beer: [
          new Date("2026-11-13T18:00:00Z"),
          new Date("2026-11-13T19:00:00Z"),
          new Date("2026-11-13T20:00:00Z"),
        ],
      }),
      [{ ...BEER, quantity: 2 }, SMALL_BEER, WATER],
    );

    expect(result.ok).toBe(true);
  });

  it("refuses more times than drinks of a type", () => {
    const result = created(
      times({
        beer: [
          new Date("2026-11-13T18:00:00Z"),
          new Date("2026-11-13T19:00:00Z"),
        ],
      }),
      [BEER, WINE],
    );

    expect(result).toEqual({
      ok: false,
      issues: [
        {
          path: ["drinkTimes", "beer"],
          message: "holds 2 times for 1 drinks",
        },
      ],
    });
  });

  it("refuses a time for a type that was not drunk", () => {
    const result = created(
      times({ wine: [new Date("2026-11-13T18:00:00Z")] }),
      [BEER, WATER],
    );

    expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toEqual([
      ["drinkTimes", "wine"],
    ]);
  });

  it("does not count a time outside the window against the drinks", () => {
    const result = created(
      times({
        wine: [
          new Date("2026-11-13T18:00:00Z"),
          new Date("2026-11-15T18:00:00Z"),
        ],
      }),
      [WINE],
      new Date("2026-11-16T12:00:00Z"),
    );

    expect(result).toEqual({
      ok: true,
      value: times({ wine: [new Date("2026-11-13T18:00:00Z")] }),
    });
  });
});

describe("hasDrinkTimes", () => {
  it("tells whether any type holds a time", () => {
    expect(hasDrinkTimes(NO_DRINK_TIMES)).toBe(false);
    expect(
      hasDrinkTimes(times({ spirits: [new Date("2026-11-13T22:00:00Z")] })),
    ).toBe(true);
  });
});
