import type {
  AreaInsightsResponse,
  DaySummary,
  InsightRule,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../../test/fake-api";
import { emptyGarminDay, garminNight } from "../../../../test/fake-garmin-api";
import { weekProgress } from "../../../../test/week-fixtures";
import { addDays, addWeeks, isoWeekOf } from "../../../data";
import { toDaySummary } from "../../../data/queries/saved-day";
import { wordingOf } from "../../../style";
import {
  alcoholFreePerWeek,
  dailyChartOf,
  drinksPerWeek,
  weekFacts,
} from "./drinks-figures";
import {
  drinksAveragesOf,
  NO_DRINKS_AVERAGES,
  recentAverage,
  sleepAveragesOf,
} from "./recent-averages";
import { scoreRingOf } from "./sleep-figures";
import { insightWithPeriod } from "./studio-insight";

const TODAY = "2026-11-18";
const THIS_WEEK = isoWeekOf(TODAY);

function week(back: number, drinks: number, loggedDays = 7) {
  return weekProgress({
    isoWeek: addWeeks(THIS_WEEK, -back),
    loggedDays,
    alcohol: { ...weekProgress().alcohol, drinks, alcoholFreeDays: 7 - drinks },
  });
}

function day(back: number, waterGlasses: number): DaySummary {
  return toDaySummary(
    dayResponse(
      addDays(TODAY, -back),
      waterGlasses === 0
        ? {}
        : { drinks: [{ type: "water", quantity: waterGlasses }] },
    ),
  );
}

const night = (back: number, overrides: Parameters<typeof garminNight>[0]) => ({
  ...emptyGarminDay(addDays(TODAY, -back)),
  sleep: garminNight(overrides),
});

describe("an average of the latest periods", () => {
  it("covers thirty values at most and says how many it covers", () => {
    const values = Array.from({ length: 40 }, (_, index) =>
      index < 10 ? 100 : 2,
    );

    expect(recentAverage(values)).toEqual({ value: 2, periods: 30 });
    expect(recentAverage([1, 2])).toEqual({ value: 1.5, periods: 2 });
    expect(recentAverage([])).toBeNull();
  });
});

describe("the averages of Drinks", () => {
  it("cover the complete weeks with something logged, more than the weeks drawn, and leave this week out", () => {
    const weeks = [
      ...Array.from({ length: 16 }, (_, index) => week(17 - index, 4)),
      week(1, 0, 0),
      week(0, 1),
    ];
    const { drinks, alcoholFreeDays } = drinksAveragesOf(weeks, [], TODAY);

    expect(drinks).toEqual({ value: 4, periods: 16 });
    expect(alcoholFreeDays).toEqual({ value: 3, periods: 16 });
  });

  it("cover the logged days before today", () => {
    const { water } = drinksAveragesOf(
      [],
      [day(3, 4), day(2, 0), day(1, 8), day(0, 1)],
      TODAY,
    );

    expect(water).toEqual({ value: 1500, periods: 2 });
  });
});

describe("the averages of Sleep", () => {
  it("cover the nights with a score, and the nights of three to twelve hours, nine at most", () => {
    const hour = 3600;
    const averages = sleepAveragesOf([
      night(4, { score: null, totalSeconds: 2 * hour }),
      night(3, { score: 70, totalSeconds: 13 * hour }),
      night(2, { score: 80, totalSeconds: 11 * hour }),
      night(1, { score: 90, totalSeconds: 7 * hour }),
      emptyGarminDay(TODAY),
    ]);

    expect(averages).toEqual({
      score: { value: 80, periods: 3 },
      asleep: { value: 8 * hour, periods: 2 },
    });
  });
});

const AVERAGES = {
  ...NO_DRINKS_AVERAGES,
  drinks: { value: 3.62, periods: 17 },
  alcoholFreeDays: { value: 4.4, periods: 17 },
};

const spaced = (text: string): string =>
  text.replaceAll("\u00a0", " ").replaceAll("\u202f", " ");

describe("the period of an average", () => {
  const weeks = [week(1, 5), week(0, 1)];

  it.each([
    [
      "en",
      "On average 3.6 alcoholic drinks a week over 17 weeks.",
      "On average 4.4 alcohol-free days a week over 17 weeks.",
      ["3.6 a week", "over 17 weeks"],
      ["0.02 kg · over 2 weeks"],
    ],
    [
      "fr",
      "En moyenne 3,6 verres d’alcool par semaine sur 17 semaines.",
      "En moyenne 4,4 jours sans alcool par semaine sur 17 semaines.",
      ["3,6 par semaine", "sur 17 semaines"],
      ["0,02 kg · sur 2 semaines"],
    ],
  ] as const)(
    "is said with it in %s",
    (language, drinks, free, [value, note], [total]) => {
      const wording = wordingOf(language);
      const withEnergy = weeks.map((each) => ({
        ...each,
        drinksEnergy: { ...each.drinksEnergy, alcoholicKcal: 77 },
      }));

      expect(
        spaced(
          drinksPerWeek(weeks, undefined, AVERAGES.drinks, wording).summary,
        ),
      ).toContain(drinks);
      expect(
        spaced(
          alcoholFreePerWeek(
            weeks,
            undefined,
            AVERAGES.alcoholFreeDays,
            wording,
          ).summary,
        ),
      ).toContain(free);
      expect(
        weekFacts("drinks", weeks, undefined, AVERAGES, wording)[0],
      ).toMatchObject({ value, note });
      expect(
        spaced(
          weekFacts("energy", withEnergy, undefined, AVERAGES, wording)[0]
            ?.note ?? "",
        ),
      ).toBe(total);
    },
  );

  it("is left out with the average while there is no complete week", () => {
    const wording = wordingOf("en");

    expect(
      drinksPerWeek(weeks, undefined, null, wording).summary,
    ).not.toContain("average");
    expect(
      weekFacts("drinks", weeks, undefined, NO_DRINKS_AVERAGES, wording).map(
        ({ key }) => key,
      ),
    ).toEqual(["week"]);
  });

  it("follows the nights that were counted, beside the ring too", () => {
    const nights = [night(1, { score: 70 }), night(0, { score: 83 })];

    expect(
      scoreRingOf(
        nights[1],
        nights,
        { value: 75.4, periods: 28 },
        wordingOf("en"),
      ).notes[0],
    ).toBe("8 above your 28-night average of 75.");
  });
});

describe("a sentence that counts against an average", () => {
  const insights = (rule: InsightRule): AreaInsightsResponse => ({
    area: "drinks",
    date: TODAY,
    charts: [
      {
        chart: "water",
        exerciseId: null,
        insight: {
          text: "5 days above your average in a row",
          parts: [
            { text: "5", figure: true },
            { text: " days above your average in a row", figure: false },
          ],
          tone: "good",
          rule,
          period: { kind: "day", key: TODAY },
        },
      },
    ],
  });
  const textOf = (rule: InsightRule, period: string | null) =>
    insightWithPeriod(insights(rule), "water", period)
      ?.insight.parts.map(({ text }) => text)
      .join("");

  it("gets the period of that average, and no other sentence does", () => {
    const period = "(average over 30 days)";

    expect(textOf("streak", period)).toBe(
      "5 days above your average in a row (average over 30 days)",
    );
    expect(textOf("streak", null)).toBe("5 days above your average in a row");
    expect(textOf("record", period)).toBe("5 days above your average in a row");
    expect(insightWithPeriod(undefined, "water", period)).toBeUndefined();
  });
});

describe("the soda", () => {
  it("has its average and its total over the same days, the ones drawn", () => {
    const days = [day(2, 1), day(1, 1), day(0, 1)].map((each, index) => ({
      ...each,
      sodaMl: index * 330,
    }));
    const chart = dailyChartOf(
      "soda",
      days,
      recentAverage(days.map(({ sodaMl }) => sodaMl)),
      wordingOf("en"),
    );

    expect(chart.average).toEqual({ text: "33 cl", over: "over 3 days" });
    expect([chart.total, chart.overDaysShown]).toEqual([
      "99 cl",
      "over 3 days",
    ]);
  });
});
