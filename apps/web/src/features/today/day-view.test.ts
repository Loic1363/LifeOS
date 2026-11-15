import { goalsSchema, type WeekProgressResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../test/fake-api";
import {
  weekComparison,
  weekFigures,
  weekProgress,
} from "../../../test/week-fixtures";
import { dayCards, NO_GARMIN_DATA, NOT_LOGGED } from "./day-cards";
import {
  alcoholFreeDaysText,
  dayKpis,
  drinksComparison,
  loggedInWeek,
  weekWeightDelta,
  weightDelta,
} from "./day-kpis";

const DAY = "2026-11-11";
const EARLIER = { date: "2026-11-09", weightKg: 82.45 };
const NO_GOALS = goalsSchema.parse({});

function weekWith(
  drinks: number,
  limitDrinks: number | null,
  alcoholFreeDaysTarget: number | null = null,
): WeekProgressResponse {
  return weekProgress({
    loggedDays: 2,
    alcohol: {
      ...weekProgress().alcohol,
      drinks,
      limitDrinks,
      overLimit: limitDrinks === null ? null : drinks > limitDrinks,
      alcoholFreeDaysTarget,
    },
  });
}

function weekChanging(
  weightChangeKg: number | null,
  startWeightKg: number | null = 82.45,
  loggedDays = 3,
): WeekProgressResponse {
  const week = weekWith(4, 7, 5);
  return {
    ...week,
    weight: { ...week.weight, startWeightKg },
    comparison: weekComparison({
      to: "2026-11-11",
      days: 3,
      complete: false,
      current: weekFigures({
        drinks: 4,
        beerMl: 2000,
        alcoholFreeDays: 1,
        weightChangeKg,
        loggedDays,
      }),
      previous: {
        isoWeek: "2026-W45",
        from: "2026-11-02",
        to: "2026-11-04",
        ...weekFigures({ drinks: 6, loggedDays: 3 }),
      },
    }),
  };
}

function comparing(
  drinks: number,
  previousDrinks: number,
  overrides: Partial<WeekProgressResponse["comparison"]> = {},
): WeekProgressResponse["comparison"] {
  return weekComparison({
    to: "2026-11-11",
    days: 3,
    complete: false,
    current: weekFigures({ drinks, loggedDays: 3 }),
    previous: {
      isoWeek: "2026-W45",
      from: "2026-11-02",
      to: "2026-11-04",
      ...weekFigures({ drinks: previousDrinks, loggedDays: 3 }),
    },
    ...overrides,
  });
}

function kpisOf(sources: Partial<Parameters<typeof dayKpis>[0]>) {
  return dayKpis({
    day: undefined,
    goals: undefined,
    week: undefined,
    streak: undefined,
    ...sources,
  });
}

describe("weightDelta", () => {
  it("is neutral without a weight goal, with the arrow of the change", () => {
    expect(weightDelta(82.1, EARLIER, NO_GOALS)).toEqual({
      direction: "neutral",
      trend: "down",
      label: "0.35 kg",
    });
    expect(weightDelta(83, EARLIER, undefined)).toEqual({
      direction: "neutral",
      trend: "up",
      label: "0.55 kg",
    });
  });

  it("is positive towards a weekly loss target and negative away from it", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });

    expect(weightDelta(82.1, EARLIER, losing)).toMatchObject({
      direction: "positive",
      trend: "down",
    });
    expect(weightDelta(82.9, EARLIER, losing)).toMatchObject({
      direction: "negative",
      trend: "up",
    });
  });

  it("is positive towards a weekly gain target", () => {
    const gaining = goalsSchema.parse({ weeklyWeightChangeKg: 0.25 });

    expect(weightDelta(82.9, EARLIER, gaining)).toMatchObject({
      direction: "positive",
      trend: "up",
    });
    expect(weightDelta(82.1, EARLIER, gaining)).toMatchObject({
      direction: "negative",
      trend: "down",
    });
  });

  it("follows the target weight when there is no weekly target", () => {
    const lighter = goalsSchema.parse({ targetWeightKg: 78.5 });
    const heavier = goalsSchema.parse({ targetWeightKg: 85 });

    expect(weightDelta(82.1, EARLIER, lighter).direction).toBe("positive");
    expect(weightDelta(82.1, EARLIER, heavier).direction).toBe("negative");
    expect(
      weightDelta(82.1, EARLIER, goalsSchema.parse({ targetWeightKg: 82.45 }))
        .direction,
    ).toBe("neutral");
  });

  it("is neutral and flat when the weight did not change", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });

    expect(weightDelta(82.45, EARLIER, losing)).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0 kg",
    });
  });
});

describe("drinksComparison", () => {
  it("is a positive figure with fewer drinks than the same days of last week, the rest as plain text", () => {
    expect(drinksComparison(comparing(3, 5), "last week")).toEqual({
      delta: { direction: "positive", trend: "down", label: "2 fewer" },
      comparison: "than last week",
    });
  });

  it("is a negative figure with more drinks", () => {
    expect(drinksComparison(comparing(6, 5), "last week")).toEqual({
      delta: { direction: "negative", trend: "up", label: "1 more" },
      comparison: "than last week",
    });
  });

  it("is plain text, without a figure, with as many drinks", () => {
    expect(drinksComparison(comparing(5, 5), "last week")).toEqual({
      comparison: "Same as last week",
    });
  });

  it("states an alcohol-free week so far until the week is over, then a complete one, as plain text", () => {
    const sunday = comparing(0, 5, {
      to: "2026-11-15",
      days: 7,
      complete: true,
    });

    expect(drinksComparison(comparing(0, 5), "last week")).toEqual({
      comparison: "Alcohol-free so far",
    });
    expect(drinksComparison(sunday, "last week")).toEqual({
      comparison: "Alcohol-free so far",
    });
    expect(drinksComparison(sunday, "Week 45", true)).toEqual({
      comparison: "Alcohol-free week",
    });
  });

  it("is empty while nothing is logged in one of the two spans", () => {
    expect(drinksComparison(weekComparison(), "last week")).toEqual({});
    expect(
      drinksComparison(
        weekComparison({ current: weekFigures({ drinks: 2, loggedDays: 1 }) }),
        "last week",
      ),
    ).toEqual({});
  });

  it("names the compared week when asked to", () => {
    expect(drinksComparison(comparing(3, 5), "Week 44").comparison).toBe(
      "than Week 44",
    );
  });

  it("never reads as an allowance", () => {
    for (const comparison of [
      comparing(0, 5),
      comparing(3, 5),
      comparing(5, 5),
      comparing(6, 5),
    ]) {
      expect(
        JSON.stringify(drinksComparison(comparison, "last week")),
      ).not.toMatch(/left/i);
    }
  });
});

describe("alcoholFreeDaysText", () => {
  it("sets the days against the target", () => {
    expect(alcoholFreeDaysText(4, 5)).toBe("4 of 5 alcohol-free days");
    expect(alcoholFreeDaysText(0, 5)).toBe("0 of 5 alcohol-free days");
    expect(alcoholFreeDaysText(1, 1)).toBe("1 of 1 alcohol-free days");
  });

  it("counts the days alone without a target", () => {
    expect(alcoholFreeDaysText(3, null)).toBe("3 alcohol-free days");
    expect(alcoholFreeDaysText(1, null)).toBe("1 alcohol-free day");
  });
});

describe("weekWeightDelta", () => {
  it("is the change from Monday to the selected day, coloured by the weekly target", () => {
    const losing = goalsSchema.parse({ weeklyWeightChangeKg: -0.35 });
    const gaining = goalsSchema.parse({ weeklyWeightChangeKg: 0.25 });

    expect(weekWeightDelta(weekChanging(-0.8), losing)).toEqual({
      direction: "positive",
      trend: "down",
      label: "0.8 kg",
    });
    expect(weekWeightDelta(weekChanging(-0.8), gaining)).toMatchObject({
      direction: "negative",
      trend: "down",
    });
    expect(weekWeightDelta(weekChanging(0.4), losing)).toMatchObject({
      direction: "negative",
      trend: "up",
      label: "0.4 kg",
    });
  });

  it("follows the target weight from the weight before the week when there is no weekly target", () => {
    const lighter = goalsSchema.parse({ targetWeightKg: 78.5 });

    expect(weekWeightDelta(weekChanging(-0.8), lighter)?.direction).toBe(
      "positive",
    );
    expect(weekWeightDelta(weekChanging(-0.8, null), lighter)?.direction).toBe(
      "neutral",
    );
    expect(weekWeightDelta(weekChanging(-0.8), NO_GOALS)?.direction).toBe(
      "neutral",
    );
  });

  it("is flat when the weight did not move and absent without a change", () => {
    expect(weekWeightDelta(weekChanging(0), NO_GOALS)).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0 kg",
    });
    expect(weekWeightDelta(weekChanging(null), NO_GOALS)).toBeNull();
  });
});

describe("loggedInWeek", () => {
  it("counts the days logged from Monday to the selected day", () => {
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5))).toBe(
      "5 days logged this week",
    );
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 1))).toBe(
      "1 day logged this week",
    );
  });

  it("names the week when it is not the current one", () => {
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5), "2026-11-11")).toBe(
      "5 days logged this week",
    );
    expect(loggedInWeek(weekChanging(-0.8, 82.45, 5), "2026-11-16")).toBe(
      "5 days logged in Week 46",
    );
  });
});

describe("the footers of a past week", () => {
  const week = weekChanging(-0.8);
  const weighed = { ...dayResponse("2026-11-11"), weightKg: 82.1 };

  it("read this week while the selected week is the current one", () => {
    const [weight, , streak] = kpisOf({
      day: weighed,
      week,
      streak: { current: 3, longest: 12 },
      today: "2026-11-13",
    });

    expect(weight?.comparison).toBe("this week");
    expect(streak?.comparison).toBe("3 days logged this week");
  });

  it("name the week of the alcohol figure and the week it is compared with", () => {
    const [, current] = kpisOf({ week, today: "2026-11-13" });
    const [, past] = kpisOf({ week, today: "2026-11-18" });

    expect(current).toMatchObject({
      label: "Alcohol this week",
      delta: { label: "2 fewer" },
      comparison: "than last week",
    });
    expect(past).toMatchObject({
      label: "Alcohol in Week 46",
      delta: { label: "2 fewer" },
      comparison: "than Week 45",
      note: "1 of 5 alcohol-free days",
    });
  });

  it("name the week once the current day is in a later week", () => {
    const [weight, , streak] = kpisOf({
      day: weighed,
      week,
      streak: { current: 3, longest: 12 },
      today: "2026-11-18",
    });

    expect(weight).toMatchObject({
      delta: { label: "0.8 kg", trend: "down" },
      comparison: "in Week 46",
    });
    expect(streak?.comparison).toBe("3 days logged in Week 46");
  });
});

describe("dayKpis", () => {
  it("is the weight, the alcohol of the week and the streak, without mood and energy", () => {
    expect(kpisOf({}).map((kpi) => kpi.label)).toEqual([
      "Weight",
      "Alcohol this week",
      "Streak",
    ]);
  });

  it("shows placeholders while nothing is loaded", () => {
    expect(kpisOf({})).toEqual([
      { label: "Weight", marker: "body", value: "–" },
      { label: "Alcohol this week", marker: "drinks", value: "–" },
      { label: "Streak", marker: "neutral", value: "–" },
    ]);
  });

  it("shows an empty day", () => {
    const [weight, alcohol, streak] = kpisOf({
      day: dayResponse(DAY),
      goals: NO_GOALS,
      week: weekProgress(),
      streak: { current: 0, longest: 0 },
    });

    expect(weight).toEqual({
      label: "Weight",
      marker: "body",
      value: "–",
      placeholder: "Not logged",
    });
    expect(alcohol).toEqual({
      label: "Alcohol this week",
      marker: "drinks",
      value: "0",
      unit: "drinks",
      note: "0 alcohol-free days",
    });
    expect(streak).toEqual({
      label: "Streak",
      marker: "neutral",
      value: "0",
      unit: "days",
      comparison: "0 days logged this week",
    });
  });

  it("shows a filled day against its goals, with the footers of the week", () => {
    const [weight, alcohol, streak] = kpisOf({
      day: dayResponse(DAY, { weightKg: 82.1, mood: 4, energy: 2 }),
      goals: goalsSchema.parse({
        weeklyDrinkLimit: 7,
        weeklyAlcoholFreeDays: 5,
        weeklyWeightChangeKg: -0.35,
      }),
      week: weekChanging(-0.35),
      streak: { current: 1, longest: 12 },
    });

    expect(weight).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
      delta: { direction: "positive", trend: "down", label: "0.35 kg" },
      comparison: "this week",
    });
    expect(alcohol).toEqual({
      label: "Alcohol this week",
      marker: "drinks",
      value: "4",
      unit: "drinks",
      delta: { direction: "positive", trend: "down", label: "2 fewer" },
      comparison: "than last week",
      note: "1 of 5 alcohol-free days",
    });
    expect(streak).toEqual({
      label: "Streak",
      marker: "neutral",
      value: "1",
      unit: "day",
      comparison: "3 days logged this week",
    });
  });

  it("says when no earlier weight exists, once the week is known", () => {
    const day = dayResponse(DAY, { weightKg: 82.1 });

    expect(kpisOf({ day })[0]).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
    });
    expect(kpisOf({ day, week: weekChanging(null, null) })[0]).toEqual({
      label: "Weight",
      marker: "body",
      value: "82.1",
      unit: "kg",
      comparison: "No earlier weight",
    });
  });

  it("keeps the change of the week on a day without a weight", () => {
    expect(
      kpisOf({ day: dayResponse(DAY), week: weekChanging(-0.8) })[0],
    ).toEqual({
      label: "Weight",
      marker: "body",
      value: "–",
      placeholder: "Not logged",
      delta: { direction: "neutral", trend: "down", label: "0.8 kg" },
      comparison: "this week",
    });
  });
});

describe("dayCards", () => {
  it("come in the order Weight, Sleep, Activity, Heart, Drinks, Social, Learning, Gym, Mood and energy", () => {
    expect(
      dayCards(dayResponse(DAY)).map((card) => [
        card.id,
        card.title,
        card.empty,
        card.section,
      ]),
    ).toEqual([
      ["body", "Body", NOT_LOGGED, "body"],
      ["sleep", "Sleep", NO_GARMIN_DATA, undefined],
      ["activity", "Activity", NO_GARMIN_DATA, undefined],
      ["heart", "Heart", NO_GARMIN_DATA, undefined],
      ["drinks", "Drinks", NOT_LOGGED, "drinks"],
      ["social", "Social", undefined, "outings"],
      ["learning", "Learning", NOT_LOGGED, "learning"],
      ["gym", "Gym", undefined, "gym"],
      ["scores", "Mood and energy", NOT_LOGGED, "scores"],
    ]);
  });

  it("shows the values of a filled day", () => {
    const [body, , , , drinks, social, , , scores] = dayCards(
      dayResponse(DAY, {
        weightKg: 82.45,
        drinks: [
          { type: "water", quantity: 6 },
          { type: "coffee", quantity: 1 },
          { type: "beer", quantity: 3 },
          { type: "beer", sizeMl: 330, quantity: 1 },
          { type: "wine", quantity: 1 },
        ],
        outings: [
          {
            description: "Shopping at Rive Gauche",
            start: "13:00",
            end: "16:00",
            people: ["Romain"],
          },
          {
            description: "Birthday at Chez Franz",
            start: "22:00",
            end: "02:30",
            people: ["Romain", "Sarah"],
          },
        ],
        mood: 4,
        energy: 2,
      }),
    );

    expect(body).toMatchObject({
      area: "body",
      title: "Weight",
      lines: ["82.45 kg"],
    });
    expect(drinks).toMatchObject({
      area: "drinks",
      title: "Drinks",
      lines: [
        "4 beers · 1.83 L",
        "1 wine · 12.5 cl",
        "Water 1.5 L",
        "Coffee 1 cup",
      ],
    });
    expect(social).toMatchObject({
      area: "social",
      title: "Social",
      section: "outings",
      openLabel: "Log outings",
      lines: [
        "Shopping at Rive Gauche, 13:00–16:00 · with Romain",
        "Birthday at Chez Franz, 22:00–02:30, ends next day · with Romain, Sarah",
      ],
    });
    expect(scores).toMatchObject({
      title: "Mood and energy",
      lines: ["Mood 4/5 · Energy 2/5"],
    });
    expect(scores?.area).toBeUndefined();
    expect([body, drinks, social, scores].map((card) => card?.empty)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("shows the alcoholic drinks of the day first, one drink per serving, then water, coffee and soda", () => {
    const drinksOf = (drinks: Parameters<typeof dayResponse>[1]) =>
      dayCards(dayResponse(DAY, drinks)).find((card) => card.id === "drinks");

    expect(
      drinksOf({
        drinks: [
          { type: "soda", quantity: 1 },
          { type: "beer", sizeMl: 330, quantity: 2 },
          { type: "spirits", quantity: 1 },
        ],
      })?.lines,
    ).toEqual(["2 beers · 66 cl", "1 spirit · 4 cl", "Soda 33 cl"]);
    expect(
      drinksOf({
        drinks: [
          { type: "beer", quantity: 1 },
          { type: "wine", quantity: 2 },
          { type: "spirits", quantity: 2 },
        ],
      })?.lines,
    ).toEqual(["1 beer · 50 cl", "2 wines · 25 cl", "2 spirits · 8 cl"]);
    expect(
      drinksOf({ drinks: [{ type: "water", quantity: 2 }] })?.lines,
    ).toEqual(["Water 50 cl"]);
  });

  it.each([
    [{ start: "19:30", end: "23:45" }, ["Dinner, 19:30–23:45"]],
    [{ start: "19:30" }, ["Dinner, from 19:30"]],
    [{}, ["Dinner"]],
    [{ people: ["Anne"] }, ["Dinner · with Anne"]],
  ])(
    "shows the times and the people of an outing that are known",
    (details, lines) => {
      const social = dayCards(
        dayResponse(DAY, {
          outings: [{ description: "Dinner", ...details }],
        }),
      ).find((card) => card.id === "social");

      expect(social?.lines).toEqual(lines);
    },
  );

  it("says when a day has no outing, as a plain line, and shows a single score", () => {
    const cards = dayCards(dayResponse(DAY, { energy: 3 }));
    const social = cards.find((card) => card.id === "social");
    const scores = cards.find((card) => card.id === "scores");

    expect(social).toMatchObject({ title: "Social", lines: ["No outing"] });
    expect(social?.empty).toBeUndefined();
    expect(scores?.lines).toEqual(["Energy 3/5"]);
  });
});
