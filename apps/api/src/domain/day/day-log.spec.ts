import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  type DayLogDraft,
  createDayLog as createDayLogAt,
  emptyDayLog,
  isLogged,
} from "./day-log.js";
import { NO_DRINK_TIMES } from "./drink-times.js";

const DATE = unsafeCalendarDate(2026, 11, 11);
const NOW = new Date("2026-11-12T09:00:00Z");

function createDayLog(dayDraft: DayLogDraft) {
  return createDayLogAt(dayDraft, NOW);
}

function draft(overrides: Partial<DayLogDraft> = {}): DayLogDraft {
  return {
    date: DATE,
    weightKg: null,
    drinks: [],
    drinkTimes: NO_DRINK_TIMES,
    outings: [],
    mood: null,
    energy: null,
    memo: null,
    ...overrides,
  };
}

describe("createDayLog", () => {
  it("builds an entirely empty day", () => {
    expect(createDayLog(draft())).toEqual({
      ok: true,
      value: emptyDayLog(DATE),
    });
  });

  it("builds a full day and applies the drink defaults", () => {
    const result = createDayLog(
      draft({
        weightKg: 82.45,
        drinks: [
          { type: "beer", sizeMl: null, quantity: 2, abvPercent: null },
          { type: "coffee", sizeMl: null, quantity: 3, abvPercent: null },
        ],
        drinkTimes: {
          ...NO_DRINK_TIMES,
          beer: [
            new Date("2026-11-11T21:10:00Z"),
            new Date("2026-11-11T19:40:00Z"),
          ],
        },
        outings: [
          {
            description: "Shopping",
            start: "13:00",
            end: "16:00",
            people: ["Romain"],
          },
          { description: "Concert", start: "20:00", end: "01:00", people: [] },
        ],
        mood: 4,
        energy: 3,
        memo: " a good day ",
      }),
    );

    expect(result).toEqual({
      ok: true,
      value: {
        date: DATE,
        weightKg: 82.45,
        weightEstimated: false,
        drinks: [
          { type: "beer", sizeMl: 500, quantity: 2, abvPercent: 5 },
          { type: "coffee", sizeMl: null, quantity: 3, abvPercent: null },
        ],
        drinkTimes: {
          ...NO_DRINK_TIMES,
          beer: [
            new Date("2026-11-11T19:40:00Z"),
            new Date("2026-11-11T21:10:00Z"),
          ],
        },
        outings: [
          {
            description: "Shopping",
            startMinute: 780,
            endMinute: 960,
            people: ["Romain"],
          },
          {
            description: "Concert",
            startMinute: 1200,
            endMinute: 1500,
            people: [],
          },
        ],
        mood: 4,
        energy: 3,
        memo: "a good day",
      },
    });
  });

  it("reports the broken rules of every field at once", () => {
    const result = createDayLog(
      draft({
        weightKg: 400,
        drinks: [{ type: "wine", sizeMl: 250, quantity: 0, abvPercent: null }],
        drinkTimes: {
          ...NO_DRINK_TIMES,
          spirits: [new Date("2026-11-11T21:10:00Z")],
        },
        outings: [{ description: "", start: null, end: null, people: [] }],
        mood: 0,
        energy: 9,
        memo: "x".repeat(2001),
      }),
    );

    expect(
      result.ok ? [] : result.issues.map((issue) => [...issue.path]),
    ).toEqual([
      ["weightKg"],
      ["drinks", "0", "sizeMl"],
      ["drinks", "0", "quantity"],
      ["drinkTimes", "spirits"],
      ["outings", "0", "description"],
      ["mood"],
      ["energy"],
      ["memo"],
    ]);
  });
});

describe("isLogged", () => {
  it("is false for an empty day", () => {
    expect(isLogged(emptyDayLog(DATE))).toBe(false);
  });

  it.each([
    ["weightKg", { weightKg: 80 }],
    ["mood", { mood: 3 }],
    ["energy", { energy: 3 }],
    ["memo", { memo: "something" }],
    [
      "drinks",
      {
        drinks: [{ type: "water", sizeMl: 250, quantity: 1, abvPercent: null }],
      },
    ],
  ] as const)("is true when only %s is set", (_name, overrides) => {
    const result = createDayLog(draft(overrides));

    expect(result.ok && isLogged(result.value)).toBe(true);
  });

  it("is true for a day that only holds an outing", () => {
    const result = createDayLog(
      draft({
        outings: [{ description: "Bar", start: null, end: null, people: [] }],
      }),
    );

    expect(result.ok && isLogged(result.value)).toBe(true);
  });

  it("is false for a day whose memo held only blank space", () => {
    const result = createDayLog(draft({ memo: "   " }));

    expect(result.ok && isLogged(result.value)).toBe(false);
  });
});
