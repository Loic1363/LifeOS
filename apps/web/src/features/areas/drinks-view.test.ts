import { goalsSchema, type DaySummary } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { emptyDrinkStatistics } from "../../../test/fake-api";
import { weekProgress } from "../../../test/week-fixtures";
import {
  drinksCards,
  drinksCharts,
  drinksWithBeer,
  weightImpactLines,
  type ImpactLine,
} from "./drinks-view";
import { outingRows, peopleSeenRows } from "./social-view";

const NO_ALCOHOL = weekProgress().alcohol;
const NO_ENERGY = weekProgress().drinksEnergy;

const WEEKS = [
  weekProgress({
    isoWeek: "2026-W45",
    from: "2026-11-02",
    to: "2026-11-08",
    loggedDays: 7,
    alcohol: {
      ...NO_ALCOHOL,
      drinks: 8,
      limitDrinks: 7,
      overLimit: true,
      beerMl: 3500,
      unitsUsed: 15.25,
      alcoholFreeDays: 4,
      alcoholFreeDaysTarget: 5,
    },
    drinksEnergy: {
      ...NO_ENERGY,
      kcal: 1900,
      bodyWeightKg: 1900 / 7700,
      alcoholicKcal: 1760,
      alcoholicBodyWeightKg: 1760 / 7700,
      sugaryKcal: 140,
    },
  }),
  weekProgress({
    loggedDays: 3,
    alcohol: {
      ...NO_ALCOHOL,
      drinks: 3,
      limitDrinks: 7,
      overLimit: false,
      beerMl: 0,
      unitsUsed: 6.1,
      alcoholFreeDays: 2,
      alcoholFreeDaysTarget: 5,
    },
    drinksEnergy: {
      ...NO_ENERGY,
      kcal: 640,
      bodyWeightKg: 640 / 7700,
      alcoholicKcal: 640,
      alcoholicBodyWeightKg: 640 / 7700,
    },
  }),
];

function summary(overrides: Partial<DaySummary>): DaySummary {
  return {
    date: "2026-11-11",
    logged: true,
    weightKg: null,
    weightEstimated: false,
    mood: null,
    energy: null,
    outings: [],
    alcoholicDrinks: 0,
    alcoholUnits: 0,
    coffeeCups: 0,
    waterMl: 0,
    sodaMl: 0,
    alcoholicKcal: 0,
    sugaryKcal: 0,
    hasMemo: false,
    ...overrides,
  };
}

const DAYS = [
  summary({ date: "2026-11-10", waterMl: 1500, coffeeCups: 2 }),
  summary({ date: "2026-11-11", waterMl: 750, coffeeCups: 1 }),
];

const GOALS = goalsSchema.parse({
  weeklyDrinkLimit: 7,
  weeklyAlcoholFreeDays: 5,
});

describe("the drinks charts", () => {
  const charts = drinksCharts({ weeks: WEEKS, days: DAYS, goals: GOALS });

  it("draws one bar of alcoholic drinks per week, with the beer volume as detail", () => {
    expect(charts.drinks).toEqual([
      {
        key: "2026-W45",
        label: "W45",
        title: "W45 · 2 Nov – 8 Nov",
        value: 8,
        valueText: "8 drinks · 3.5 L of beer",
      },
      {
        key: "2026-W46",
        label: "W46",
        title: "W46 · 9 Nov – 15 Nov",
        value: 3,
        valueText: "3 drinks",
      },
    ]);
    expect(drinksWithBeer(1, 330)).toBe("1 drink · 33 cl of beer");
  });

  it("draws the weekly max line, or none without a max", () => {
    expect(charts.drinksLimit).toEqual({ value: 7, label: "Max 7" });
    expect(
      drinksCharts({ weeks: WEEKS, days: DAYS, goals: goalsSchema.parse({}) })
        .drinksLimit,
    ).toBeUndefined();
  });

  it("draws one bar of alcohol-free days per week, against the logged days", () => {
    expect(
      charts.alcoholFreeDays.map((bar) => [
        bar.label,
        bar.value,
        bar.valueText,
      ]),
    ).toEqual([
      ["W45", 4, "4 alcohol-free days · 7 days logged"],
      ["W46", 2, "2 alcohol-free days · 3 days logged"],
    ]);
  });

  it("draws the weekly target line, or none without a target", () => {
    expect(charts.alcoholFreeTarget).toEqual({ value: 5, label: "Target 5" });
    expect(
      drinksCharts({ weeks: WEEKS, days: DAYS, goals: goalsSchema.parse({}) })
        .alcoholFreeTarget,
    ).toBeUndefined();
  });

  it("gives the kilocalories of alcohol of each week with their weight equivalent, without the sugary drinks", () => {
    expect(charts.energy.map((bar) => [bar.value, bar.valueText])).toEqual([
      [1760, "1,760 kcal · 0.23 kg"],
      [640, "640 kcal · 0.08 kg"],
    ]);
  });

  it("draws water and coffee for each day", () => {
    expect(charts.water.map((bar) => [bar.label, bar.valueText])).toEqual([
      ["10", "1.5 L"],
      ["11", "75 cl"],
    ]);
    expect(charts.coffee.map((bar) => [bar.title, bar.valueText])).toEqual([
      ["Tue 10 Nov", "2 cups"],
      ["Wed 11 Nov", "1 cup"],
    ]);
  });

  it("summarizes every chart for screen readers", () => {
    expect(charts.drinksSummary).toBe(
      "2 weeks from 2 Nov to 15 Nov: on average 5.5 alcoholic drinks a week. This week 3 drinks. The weekly max is 7 drinks; 1 of these weeks went over it.",
    );
    expect(charts.alcoholFreeSummary).toBe(
      "2 weeks from 2 Nov to 15 Nov: on average 3 alcohol-free days a week. This week 2 alcohol-free days. The weekly target is 5 days; 0 of these weeks reached it.",
    );
    expect(charts.energySummary).toBe(
      "2 weeks from 2 Nov to 15 Nov: 2,400 kcal · 0.31 kg from alcohol in all. This week 640 kcal · 0.08 kg.",
    );
    expect(charts.waterSummary).toBe(
      "2 days from 10 Nov to 11 Nov: on average 1.13 L of water a day.",
    );
    expect(charts.coffeeSummary).toBe(
      "2 days from 10 Nov to 11 Nov: 3 cups of coffee in all.",
    );
  });

  it("summarizes empty periods", () => {
    const empty = drinksCharts({ weeks: [], days: [], goals: undefined });
    expect(empty.drinks).toEqual([]);
    expect(empty.alcoholFreeDays).toEqual([]);
    expect(empty.drinksSummary).toBe(
      "No week: on average 0 alcoholic drinks a week. No weekly max is set.",
    );
    expect(empty.alcoholFreeSummary).toBe(
      "No week: on average 0 alcohol-free days a week. No weekly target is set.",
    );
    expect(empty.waterSummary).toBe("No day: on average 0 cl of water a day.");
  });
});

describe("the outings of the Social page", () => {
  it("gives one row per outing, newest day first, with its times and people", () => {
    expect(
      outingRows([
        summary({
          date: "2026-10-30",
          outings: [
            {
              description: "Concert",
              start: "20:00",
              end: null,
              endsNextDay: false,
              people: [],
            },
          ],
        }),
        summary({ date: "2026-11-01" }),
        summary({
          date: "2026-11-07",
          outings: [
            {
              description: "Shopping at Rive Gauche",
              start: "13:00",
              end: "16:00",
              endsNextDay: false,
              people: ["Romain"],
            },
            {
              description: "Birthday at Lea's",
              start: "22:00",
              end: "02:30",
              endsNextDay: true,
              people: ["Romain", "Sarah"],
            },
          ],
        }),
        summary({
          date: "2026-11-09",
          outings: [
            {
              description: "Coffee",
              start: null,
              end: null,
              endsNextDay: false,
              people: [],
            },
          ],
        }),
      ]),
    ).toEqual([
      { key: "2026-11-09-0", lead: "Mon 9 Nov", title: "Coffee" },
      {
        key: "2026-11-07-0",
        lead: "Sat 7 Nov",
        title: "Shopping at Rive Gauche",
        detail: "13:00–16:00 · with Romain",
      },
      {
        key: "2026-11-07-1",
        lead: "Sat 7 Nov",
        title: "Birthday at Lea's",
        detail: "22:00–02:30, ends next day · with Romain, Sarah",
      },
      {
        key: "2026-10-30-0",
        lead: "Fri 30 Oct",
        title: "Concert",
        detail: "from 20:00",
      },
    ]);
  });

  it("gives each person seen as plain text with a number of outings, in the order received", () => {
    expect(
      peopleSeenRows([
        { name: "Romain", outings: 4 },
        { name: "Sarah", outings: 1 },
      ]),
    ).toEqual([
      { key: "Romain", text: "Romain · 4" },
      { key: "Sarah", text: "Sarah · 1" },
    ]);
    expect(peopleSeenRows([])).toEqual([]);
  });
});

describe("drinksCards", () => {
  it("waits for the statistics", () => {
    expect(drinksCards(undefined)).toEqual({
      monthDrinks: { label: "Alcohol this month", value: "–" },
      alcoholFreeDays: { label: "Alcohol-free days this month", value: "–" },
      monthEnergy: { label: "Alcohol energy this month", value: "–" },
      sugaryDrinks: { label: "Sugary drinks this month", value: "–" },
    });
  });

  it("compares the month like for like, in drinks, with the change as plain text", () => {
    const { alcoholFreeDays, monthDrinks, monthEnergy } = drinksCards({
      ...emptyDrinkStatistics("2026-11-13"),
      lastAlcoholicDrink: { date: "2026-11-07", daysSince: 6 },
      month: {
        from: "2026-11-01",
        to: "2026-11-13",
        loggedDays: 13,
        alcoholFreeDays: 10,
        alcoholicDrinks: 4,
        alcoholUnits: 8.580375,
        alcoholicKcal: 777.62,
        alcoholicBodyWeightKg: 0.10099,
        sugaryKcal: 0,
        sugaryBodyWeightKg: 0,
      },
      previousMonth: {
        from: "2026-10-01",
        to: "2026-10-13",
        alcoholicDrinks: 6,
        alcoholUnits: 11.8,
      },
      changes: {
        alcoholicDrinks: -2,
        alcoholicDrinksFraction: -1 / 3,
        alcoholUnits: -3.219625,
        alcoholUnitsFraction: -0.272849,
      },
    });
    expect(alcoholFreeDays).toEqual({
      label: "Alcohol-free days this month",
      value: "10",
      unit: "days",
      comparison: "of 13 days logged",
    });
    expect(monthDrinks).toEqual({
      label: "Alcohol this month",
      value: "4",
      unit: "drinks",
      deltaStyle: "text",
      delta: {
        direction: "positive",
        trend: "down",
        label: "−2 drinks · −33.3 %",
      },
      comparison: "6 drinks by 13 Oct · ≈ 8.6 standard units",
    });
    expect(monthEnergy).toEqual({
      label: "Alcohol energy this month",
      value: "778",
      unit: "kcal",
      comparison: "0.1 kg of body weight",
    });
  });

  it("is neutral when the month holds as many drinks, and negative with more", () => {
    const cardWith = (alcoholicDrinks: number, fraction: number | null) =>
      drinksCards({
        ...emptyDrinkStatistics("2026-11-13"),
        changes: {
          alcoholicDrinks,
          alcoholicDrinksFraction: fraction,
          alcoholUnits: 0,
          alcoholUnitsFraction: null,
        },
      }).monthDrinks;

    expect(cardWith(0, 0).delta).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0 drinks",
    });
    expect(cardWith(1, null).delta).toEqual({
      direction: "negative",
      trend: "up",
      label: "+1 drink",
    });
  });

  it("keeps the standard units as the only mention of units, and explains nothing", () => {
    const cards = drinksCards(emptyDrinkStatistics("2026-11-13"));
    const texts = [
      cards.monthDrinks,
      cards.alcoholFreeDays,
      cards.monthEnergy,
      cards.sugaryDrinks,
    ]
      .flatMap((card) => [
        card.label,
        card.value,
        card.unit ?? "",
        card.comparison ?? "",
        card.delta?.label ?? "",
        card.note ?? "",
      ])
      .join(" ");

    expect(texts.match(/\bunits?\b/g)).toEqual(["units"]);
    expect(texts).toContain("≈ 0 standard units");
    expect(texts).not.toMatch(/would have|instead of|Beer since|last drink/i);
  });

  it("gives the energy of the sugary drinks of the month with its weight equivalent", () => {
    const statistics = emptyDrinkStatistics("2026-11-13");

    expect(
      drinksCards({
        ...statistics,
        month: {
          ...statistics.month,
          sugaryKcal: 699.6,
          sugaryBodyWeightKg: 0.090857,
        },
      }).sugaryDrinks,
    ).toEqual({
      label: "Sugary drinks this month",
      value: "700",
      unit: "kcal",
      comparison: "0.09 kg of body weight · soda",
    });
  });
});

describe("weightImpactLines", () => {
  const STATISTICS = emptyDrinkStatistics("2026-11-13");

  function texts(lines: readonly ImpactLine[]): string[] {
    return lines.map((line) => line.parts.map((part) => part.text).join(""));
  }

  function tones(lines: readonly ImpactLine[]): (string | undefined)[] {
    return lines.flatMap((line) =>
      line.parts
        .filter((part) => part.figure === true)
        .map((part) => part.tone),
    );
  }

  it("writes the month, the change without alcohol and next month, with one decimal", () => {
    const lines = weightImpactLines({
      ...STATISTICS,
      weightImpact: {
        monthKg: 0.3,
        withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -1.2 },
        nextMonth: { kg: 0.4, days: 31 },
      },
    });
    expect(texts(lines)).toEqual([
      "Alcohol this month: 0.3 kg",
      "Without it: −1.2 kg instead of −0.9 kg",
      "At this pace: +0.4 kg next month",
    ]);
    expect(tones(lines)).toEqual([undefined, undefined, undefined, "negative"]);
  });

  it("keeps one decimal on whole figures and signs a weight gain", () => {
    const lines = weightImpactLines({
      ...STATISTICS,
      weightImpact: {
        monthKg: 1,
        withoutAlcohol: { actualChangeKg: 2, withoutAlcoholChangeKg: 1 },
        nextMonth: { kg: 1, days: 30 },
      },
    });
    expect(texts(lines)).toEqual([
      "Alcohol this month: 1.0 kg",
      "Without it: +1.0 kg instead of +2.0 kg",
      "At this pace: +1.0 kg next month",
    ]);
  });

  it("leaves out the lines it cannot compute", () => {
    expect(
      texts(
        weightImpactLines({
          ...STATISTICS,
          weightImpact: { monthKg: 0.3, withoutAlcohol: null, nextMonth: null },
        }),
      ),
    ).toEqual(["Alcohol this month: 0.3 kg"]);
  });

  it("states a month without alcohol in green, without comparing equal changes, and a flat projection in ink", () => {
    const lines = weightImpactLines({
      ...STATISTICS,
      weightImpact: {
        monthKg: 0,
        withoutAlcohol: { actualChangeKg: -0.9, withoutAlcoholChangeKg: -0.9 },
        nextMonth: { kg: 0, days: 31 },
      },
    });
    expect(texts(lines)).toEqual([
      "Alcohol this month: 0.0 kg",
      "At this pace: 0.0 kg next month",
    ]);
    expect(tones(lines)).toEqual(["positive", undefined]);
  });

  it("waits for the statistics", () => {
    expect(texts(weightImpactLines(undefined))).toEqual([
      "Alcohol this month: –",
    ]);
  });
});
