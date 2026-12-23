import { goalsSchema, type DaySummary } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { weekProgress } from "../../../../test/week-fixtures";
import type { Language, Sentence } from "../../../language";
import { wordingOf } from "../../../style";
import { alcoholFreeRingView } from "./AlcoholFreeRing";
import {
  bestInWeeks,
  drinksSentence,
  limitStandingOf,
  type DrinksSentenceSources,
} from "./drinks-sentence";

const TODAY = "2026-11-18";
const YESTERDAY = "2026-11-17";
const NOW = new Date("2026-11-18T12:00:00+01:00");

function textOf(sentence: Sentence): string {
  return sentence
    .map((part) => (typeof part === "string" ? part : `[${part.pill}]`))
    .join("")
    .replaceAll("\u00a0", " ")
    .replaceAll("\u202f", " ");
}

function day(overrides: Partial<DaySummary> = {}): DaySummary {
  return {
    date: TODAY,
    logged: true,
    weightKg: null,
    weightEstimated: false,
    mood: null,
    energy: null,
    outings: [],
    alcoholicDrinks: 0,
    alcoholUnits: 0,
    coffeeCups: 2,
    waterMl: 1500,
    sodaMl: 0,
    alcoholicKcal: 0,
    sugaryKcal: 0,
    hasMemo: false,
    ...overrides,
  };
}

function weeks(...freeDays: readonly number[]) {
  return freeDays.map((alcoholFreeDays) =>
    weekProgress({
      alcohol: { ...weekProgress().alcohol, drinks: 5, alcoholFreeDays },
    }),
  );
}

const COUNTING = {
  state: "counting",
  currentStretchStart: "2026-11-10T11:00:00.000Z",
  countedFrom: "last_drink",
  lastDrinkDay: "2026-11-10",
  longestStretch: {
    start: "2026-10-01T10:00:00.000Z",
    end: "2026-10-12T10:00:00.000Z",
  },
} as const;

function drinks(
  overrides: Partial<DrinksSentenceSources> = {},
  language: Language = "en",
): string {
  return textOf(
    drinksSentence(
      {
        today: TODAY,
        chosen: TODAY,
        days: [day({ date: YESTERDAY }), day()],
        weeks: weeks(6, 3, 3, 4),
        goals: goalsSchema.parse({ weeklyDrinkLimit: 7 }),
        stretch: COUNTING,
        now: NOW,
        short: false,
        ...overrides,
      },
      wordingOf(language),
    ),
  );
}

describe("the sentence of Drinks", () => {
  it("counts the days without alcohol, and names a best only when it is one", () => {
    expect(drinks()).toBe(
      "You have been [alcohol-free for 8 days] and counted [4 alcohol-free days] this week, your best in 3 weeks.",
    );
    expect(drinks({ weeks: weeks(3, 4, 4) })).toBe(
      "You have been [alcohol-free for 8 days] and counted [4 alcohol-free days] this week.",
    );
    expect(bestInWeeks([5, 1, 2, 3])).toBe(3);
    expect(bestInWeeks([1, 1, 2, 3])).toBe(4);
    expect(bestInWeeks([1, 3])).toBeNull();
    expect(bestInWeeks([1, 3, 3])).toBeNull();
    expect(bestInWeeks([])).toBeNull();
  });

  it("names the longest stretch, the fresh start and a stretch of months", () => {
    expect(
      drinks({
        stretch: {
          ...COUNTING,
          longestStretch: { start: COUNTING.currentStretchStart, end: null },
        },
      }),
    ).toBe(
      "You have been [alcohol-free for 8 days], your longest stretch yet, and counted [4 alcohol-free days] this week.",
    );
    expect(
      drinks({ stretch: { ...COUNTING, countedFrom: "fresh_start" } }),
    ).toBe(
      "You have been [alcohol-free for 8 days], since your fresh start, and counted [4 alcohol-free days] this week.",
    );
    expect(
      drinks({
        stretch: {
          ...COUNTING,
          currentStretchStart: "2026-09-15T10:00:00.000Z",
        },
      }),
    ).toContain("[alcohol-free for 2 months and 3 days]");
  });

  it("says when no drink was ever logged, and how long ago a recent one was", () => {
    expect(drinks({ stretch: { state: "no_data" } })).toBe(
      "No alcoholic drink is logged yet. You counted [4 alcohol-free days] this week.",
    );
    expect(
      drinks({
        stretch: {
          ...COUNTING,
          currentStretchStart: "2026-11-18T05:00:00.000Z",
        },
      }),
    ).toBe(
      "Your last drink was [6 h ago]. You counted [4 alcohol-free days] this week.",
    );
  });

  it("sets the drinks of today against the limit of the week", () => {
    const withDrinks = (limit: number | null): string =>
      drinks({
        days: [day({ alcoholicDrinks: 2 })],
        goals: goalsSchema.parse({ weeklyDrinkLimit: limit }),
      });

    expect(withDrinks(7)).toBe(
      "You had [2 drinks] today and [5] this week, 2 under your limit.",
    );
    expect(withDrinks(5)).toBe(
      "You had [2 drinks] today and [5] this week, exactly your limit.",
    );
    expect(withDrinks(4)).toBe(
      "You had [2 drinks] today and [5] this week, 1 over your limit.",
    );
    expect(withDrinks(null)).toBe(
      "You had [2 drinks] today and [5] this week.",
    );
    expect(limitStandingOf(0, 0)).toEqual({ kind: "at" });
  });

  it("tells a past day: with drinks, alcohol-free, not logged", () => {
    const past = (yesterday: DaySummary): string =>
      drinks({ chosen: YESTERDAY, days: [yesterday, day()] });

    expect(past(day({ date: YESTERDAY, alcoholicDrinks: 1 }))).toBe(
      "On Tuesday 17 November, you had [1 drink] with [1.5 L of water] and [2 coffees].",
    );
    expect(past(day({ date: YESTERDAY, waterMl: 0, coffeeCups: 1 }))).toBe(
      "Tuesday 17 November was [alcohol-free] with [1 coffee].",
    );
    expect(past(day({ date: YESTERDAY, waterMl: 0, coffeeCups: 0 }))).toBe(
      "Tuesday 17 November was [alcohol-free].",
    );
    expect(past(day({ date: YESTERDAY, logged: false }))).toBe(
      "Nothing is logged for Tuesday 17 November.",
    );
  });

  it("is shorter on the phone, with the water and the coffee of today", () => {
    expect(drinks({ short: true })).toBe(
      "You have been [alcohol-free for 8 days] with [1.5 L of water] and [2 coffees] today.",
    );
    expect(
      drinks({ short: true, days: [day({ waterMl: 0, coffeeCups: 0 })] }),
    ).toContain("and counted");
  });

  it("has its own French in every situation", () => {
    expect(drinks({}, "fr")).toBe(
      "Vous êtes [sans alcool depuis 8 jours] et comptez [4 jours sans alcool] cette semaine, votre meilleur résultat en 3 semaines.",
    );
    expect(drinks({ short: true }, "fr")).toBe(
      "Vous êtes [sans alcool depuis 8 jours] avec [1,5 L d’eau] et [2 cafés] aujourd’hui.",
    );
    expect(drinks({ days: [day({ alcoholicDrinks: 2 })] }, "fr")).toBe(
      "Vous avez bu [2 verres] aujourd’hui et [5] cette semaine, 2 de moins que votre limite.",
    );
    expect(drinks({ chosen: YESTERDAY }, "fr")).toBe(
      "Le mardi 17 novembre était [sans alcool] avec [1,5 L d’eau] et [2 cafés].",
    );
    expect(drinks({ stretch: { state: "no_data" } }, "fr")).toBe(
      "Aucun verre d’alcool n’est encore noté. Vous comptez [4 jours sans alcool] cette semaine.",
    );
  });
});

describe("the alcohol-free ring", () => {
  const ring = (stretch: Parameters<typeof alcoholFreeRingView>[0]) =>
    alcoholFreeRingView(stretch, NOW, wordingOf("en"));

  it("fills towards the longest stretch and says what is left", () => {
    const view = ring(COUNTING);

    expect(view.fraction).toBeCloseTo(8 / 11, 2);
    expect([view.value, view.detail]).toEqual(["8 d", "0 h 00 min"]);
    expect(view.note).toBe(
      "3 d 0 h to go to match your longest stretch, 11 d 0 h, 1 to 12 Oct.",
    );
  });

  it("is full on the longest stretch, and empty without a drink or an answer", () => {
    expect(
      ring({
        ...COUNTING,
        longestStretch: { start: COUNTING.currentStretchStart, end: null },
      }),
    ).toMatchObject({
      fraction: 1,
      note: "Your longest stretch yet, since 10 Nov.",
    });
    expect(ring({ state: "no_data" })).toMatchObject({
      fraction: null,
      value: "–",
      note: "No drink logged yet",
    });
    expect(ring(undefined)).toMatchObject({ fraction: null, note: "" });
  });
});
