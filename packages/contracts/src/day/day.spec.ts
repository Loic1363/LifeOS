import { describe, expect, it } from "vitest";
import {
  calendarDateSchema,
  isoWeekSchema,
  timeOfDaySchema,
} from "../common/calendar.js";
import {
  dayInputSchema,
  dayRangeQuerySchema,
  dayResponseSchema,
  daySummarySchema,
} from "./day.js";
import { outingInputSchema, outingSchema } from "./outing.js";

function issuePaths(value: unknown): readonly string[] {
  const result = dayInputSchema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
}

describe("calendarDateSchema", () => {
  it("accepts a date in YYYY-MM-DD form", () => {
    expect(calendarDateSchema.parse("2026-11-11")).toBe("2026-11-11");
  });

  it.each(["2026-11-1", "26-11-11", "2026/11/11", "", "today"])(
    "refuses %s",
    (text) => {
      expect(calendarDateSchema.safeParse(text).success).toBe(false);
    },
  );
});

describe("timeOfDaySchema", () => {
  it.each(["00:00", "04:59", "23:59"])("accepts %s", (text) => {
    expect(timeOfDaySchema.parse(text)).toBe(text);
  });

  it.each(["24:00", "23:60", "9:30", "0930"])("refuses %s", (text) => {
    expect(timeOfDaySchema.safeParse(text).success).toBe(false);
  });
});

describe("isoWeekSchema", () => {
  it.each(["2026-W01", "2026-W46", "2026-W53"])("accepts %s", (text) => {
    expect(isoWeekSchema.parse(text)).toBe(text);
  });

  it.each(["2026-W00", "2026-W54", "2026-W4", "2026-46", "2026-w46"])(
    "refuses %s",
    (text) => {
      expect(isoWeekSchema.safeParse(text).success).toBe(false);
    },
  );
});

describe("outingInputSchema", () => {
  it("fills in the missing times and people of an outing", () => {
    expect(outingInputSchema.parse({ description: "Concert" })).toEqual({
      description: "Concert",
      start: null,
      end: null,
      people: [],
    });
  });

  it("refuses an outing without a description", () => {
    expect(outingInputSchema.safeParse({}).success).toBe(false);
    expect(outingInputSchema.safeParse({ description: "" }).success).toBe(
      false,
    );
  });

  it("accepts a description of 1 to 120 characters", () => {
    expect(outingInputSchema.safeParse({ description: "x" }).success).toBe(
      true,
    );
    expect(
      outingInputSchema.safeParse({ description: "x".repeat(120) }).success,
    ).toBe(true);
    expect(
      outingInputSchema.safeParse({ description: "x".repeat(121) }).success,
    ).toBe(false);
  });

  it("takes times of day and names of 1 to 40 characters, twelve at most", () => {
    expect(
      outingInputSchema.parse({
        description: "Shopping at Rive Gauche",
        start: "13:00",
        end: "16:00",
        people: ["Romain", "Sarah"],
      }),
    ).toEqual({
      description: "Shopping at Rive Gauche",
      start: "13:00",
      end: "16:00",
      people: ["Romain", "Sarah"],
    });
    expect(
      outingInputSchema.safeParse({ description: "Bar", start: "25:00" })
        .success,
    ).toBe(false);
    expect(
      outingInputSchema.safeParse({ description: "Bar", people: [""] }).success,
    ).toBe(false);
    expect(
      outingInputSchema.safeParse({
        description: "Bar",
        people: ["x".repeat(41)],
      }).success,
    ).toBe(false);
    expect(
      outingInputSchema.safeParse({
        description: "Bar",
        people: Array.from({ length: 13 }, (_, index) => `P${String(index)}`),
      }).success,
    ).toBe(false);
  });

  it("refuses the flag of the earlier evening and any unknown field", () => {
    expect(
      outingInputSchema.safeParse({ description: "Bar", endsNextDay: true })
        .success,
    ).toBe(false);
    expect(
      outingInputSchema.safeParse({ description: "Bar", out: true }).success,
    ).toBe(false);
  });
});

describe("outingSchema", () => {
  it("carries whether the outing ends on the next day", () => {
    const outing = {
      description: "Bar with friends",
      start: "22:00",
      end: "01:30",
      endsNextDay: true,
      people: ["Romain"],
    };

    expect(outingSchema.parse(outing)).toEqual(outing);
    expect(
      outingSchema.safeParse({ ...outing, endsNextDay: undefined }).success,
    ).toBe(false);
  });
});

describe("dayInputSchema", () => {
  it("turns an empty body into a day where nothing is set", () => {
    expect(dayInputSchema.parse({})).toEqual({
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });
  });

  it("accepts an explicit null for every field", () => {
    expect(
      dayInputSchema.parse({
        weightKg: null,
        drinks: [],
        outings: [],
        mood: null,
        energy: null,
        memo: null,
      }),
    ).toEqual({
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [],
      mood: null,
      energy: null,
      memo: null,
    });
  });

  it("accepts a full day", () => {
    const parsed = dayInputSchema.parse({
      weightKg: 82.45,
      drinks: [{ type: "beer", quantity: 2 }],
      outings: [
        { description: "Shopping", start: "13:00", end: "16:00" },
        { description: "Concert", start: "20:00", people: ["Sarah"] },
      ],
      mood: 4,
      energy: 3,
      memo: "a good day",
    });

    expect(parsed.weightKg).toBe(82.45);
    expect(parsed.drinks).toEqual([
      { type: "beer", sizeMl: 500, quantity: 2, abvPercent: 5 },
    ]);
    expect(parsed.outings).toEqual([
      { description: "Shopping", start: "13:00", end: "16:00", people: [] },
      { description: "Concert", start: "20:00", end: null, people: ["Sarah"] },
    ]);
  });

  it("accepts the bounds of the weight and refuses what lies outside", () => {
    expect(dayInputSchema.parse({ weightKg: 20 }).weightKg).toBe(20);
    expect(dayInputSchema.parse({ weightKg: 300 }).weightKg).toBe(300);
    expect(issuePaths({ weightKg: 19.99 })).toEqual(["weightKg"]);
    expect(issuePaths({ weightKg: 300.01 })).toEqual(["weightKg"]);
    expect(issuePaths({ weightKg: 82.456 })).toEqual(["weightKg"]);
  });

  it("accepts the bounds of the scores and refuses what lies outside", () => {
    expect(dayInputSchema.parse({ mood: 1, energy: 5 }).mood).toBe(1);
    expect(issuePaths({ mood: 0 })).toEqual(["mood"]);
    expect(issuePaths({ energy: 6 })).toEqual(["energy"]);
    expect(issuePaths({ mood: 2.5 })).toEqual(["mood"]);
  });

  it("accepts a memo of 2000 characters and refuses 2001", () => {
    expect(dayInputSchema.safeParse({ memo: "x".repeat(2000) }).success).toBe(
      true,
    );
    expect(issuePaths({ memo: "x".repeat(2001) })).toEqual(["memo"]);
  });

  it("points at the serving that is wrong by its position", () => {
    expect(
      issuePaths({
        drinks: [
          { type: "beer", quantity: 1 },
          { type: "wine", sizeMl: 250, quantity: 1 },
        ],
      }),
    ).toEqual(["drinks.1.sizeMl"]);
  });

  it("points at the outing that is wrong and refuses more than twenty outings", () => {
    expect(
      issuePaths({ outings: [{ description: "Bar" }, { description: "" }] }),
    ).toEqual(["outings.1.description"]);
    expect(
      issuePaths({
        outings: Array.from({ length: 21 }, () => ({ description: "Bar" })),
      }),
    ).toEqual(["outings"]);
    expect(issuePaths({ eveningOut: null })).toEqual([""]);
  });

  it("refuses a field it does not know, naming it in the message", () => {
    const result = dayInputSchema.safeParse({ steps: 9000 });

    expect(result.success).toBe(false);
    expect(
      result.success ? [] : result.error.issues.map((issue) => issue.message),
    ).toEqual(['Unrecognized key: "steps"']);
  });

  it("reports one message per field that is wrong", () => {
    expect(
      issuePaths({ weightKg: 500, mood: 9, memo: "x".repeat(2001) }),
    ).toEqual(["weightKg", "mood", "memo"]);
  });
});

describe("dayRangeQuerySchema", () => {
  it("requires both bounds", () => {
    expect(
      dayRangeQuerySchema.parse({ from: "2026-11-01", to: "2026-11-11" }),
    ).toEqual({ from: "2026-11-01", to: "2026-11-11" });
    expect(dayRangeQuerySchema.safeParse({ from: "2026-11-01" }).success).toBe(
      false,
    );
    expect(dayRangeQuerySchema.safeParse({}).success).toBe(false);
  });
});

describe("the day answers", () => {
  const outing = {
    description: "Bar with friends",
    start: "22:00",
    end: "01:30",
    endsNextDay: true,
    people: ["Romain"],
  };
  const totals = {
    volumeMlByType: { water: 0, soda: 0, beer: 0, wine: 0, spirits: 0 },
    coffeeCups: 0,
    alcoholicDrinks: 0,
    alcoholicDrinksByType: { beer: 0, wine: 0, spirits: 0 },
    alcoholGrams: 0,
    alcoholUnits: 0,
    drinksKcal: 0,
    drinksBodyWeightKg: 0,
    alcoholicKcal: 0,
    sugaryKcal: 0,
  };

  it("carry the outings of a day and no evening", () => {
    const day = {
      date: "2026-11-14",
      weightKg: null,
      weightEstimated: false,
      drinks: [],
      drinkTimes: { beer: [], wine: [], spirits: [] },
      outings: [outing],
      mood: null,
      energy: null,
      memo: null,
      logged: true,
      totals,
    };

    expect(dayResponseSchema.parse(day)).toEqual(day);
    expect(
      dayResponseSchema.safeParse({ ...day, eveningOut: null }).success,
    ).toBe(false);
  });

  it("carry the outings in the summary of a day", () => {
    const summary = {
      date: "2026-11-14",
      logged: true,
      weightKg: null,
      weightEstimated: false,
      mood: null,
      energy: null,
      outings: [outing],
      alcoholicDrinks: 2,
      alcoholUnits: 0,
      coffeeCups: 0,
      waterMl: 0,
      sodaMl: 330,
      alcoholicKcal: 430,
      sugaryKcal: 139.92,
      hasMemo: false,
    };

    expect(daySummarySchema.parse(summary)).toEqual(summary);
    expect(
      daySummarySchema.safeParse({ ...summary, alcoholicDrinks: 1.5 }).success,
    ).toBe(false);
    expect(
      daySummarySchema.safeParse({ ...summary, alcoholicKcal: undefined })
        .success,
    ).toBe(false);
    expect(
      daySummarySchema.safeParse({ ...summary, sodaMl: undefined }).success,
    ).toBe(false);
    expect(
      daySummarySchema.safeParse({ ...summary, eveningOut: true }).success,
    ).toBe(false);
  });
});
