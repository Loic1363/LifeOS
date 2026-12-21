import {
  goalsSchema,
  type AlcoholFreeStretchResponse,
  type DaySummary,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../../../test/fake-api";
import { monthOfDrinks } from "../../../../../test/studio-fixtures";
import { weekProgress } from "../../../../../test/week-fixtures";
import { addDays } from "../../../../data";
import { toDaySummary } from "../../../../data/queries/saved-day";
import type { Language } from "../../../../language";
import { wordingOf } from "../../../../style";
import { counterViewOf } from "./alcohol-free-counter";
import { addressedTab, drinksTabOf } from "./drinks-tabs";
import { monthDrinksFigure, monthFreeDaysFigure } from "./month-figures";
import { dailySquares, energySquares, freeDaysSquares } from "./square-charts";
import { tabMatrixOf } from "./tab-matrices";
import { drinksWeekLines, freeDaysWeekLines } from "./week-lines";
import { weightRowsOf } from "./weight-rows";

const EN = wordingOf("en");
const NOW = new Date("2026-11-18T12:00:00+01:00");
const TODAY = "2026-11-18";

const plain = (text: string): string => text.replace(/[\u00a0\u202f]/g, " ");

const COUNTING = {
  state: "counting",
  currentStretchStart: "2026-11-10T11:00:00.000Z",
  countedFrom: "last_drink",
  lastDrinkDay: "2026-11-10",
  longestStretch: {
    start: "2026-10-01T10:00:00.000Z",
    end: "2026-10-12T10:00:00.000Z",
  },
} as const satisfies AlcoholFreeStretchResponse;

const counter = (
  overrides: Partial<
    Extract<AlcoholFreeStretchResponse, { state: "counting" }>
  >,
  language: Language = "en",
) => counterViewOf({ ...COUNTING, ...overrides }, NOW, wordingOf(language));

describe("the counter of alcohol-free time", () => {
  it("shows two large units and a small one, and the days toward the longest stretch", () => {
    const view = counter({});

    expect(view.slots.map(({ value, unit }) => value + unit)).toEqual([
      "8d",
      "0h",
    ]);
    expect(view.small).toMatchObject({ value: "00", unit: "min" });
    expect(view.bar).toMatchObject({ days: 8, step: 1, squares: 11 });
    expect(view.sentence).toBe(
      "8 of 11 days. Your longest stretch, 11 d 0 h, ran from 1 to 12 Oct; you match it on Saturday 21 November at 12:00.",
    );
    expect(plain(counter({}, "fr").sentence)).toBe(
      "8 sur 11 jours. Votre plus longue période a duré 11 j 0 h (1er à 12 oct.) ; vous l’égalerez le samedi 21 novembre à 12:00.",
    );
  });

  it("fills the bar when the stretch is the longest yet, and names a fresh start", () => {
    const longest = { start: COUNTING.currentStretchStart, end: null };

    expect(counter({ longestStretch: longest })).toMatchObject({
      bar: { days: 8, squares: 8 },
      sentence: "Your longest stretch yet, since 10 Nov.",
    });
    expect(
      counter({ longestStretch: longest, countedFrom: "fresh_start" }).sentence,
    ).toBe("Your longest stretch yet, since 10 Nov. Since your fresh start.");
    expect(plain(counter({ longestStretch: longest }, "fr").sentence)).toMatch(
      /[^.]\.$/,
    );
  });

  it("counts several days in a square when the longest stretch is long, and says so", () => {
    const view = counter({
      longestStretch: {
        start: "2026-01-01T10:00:00.000Z",
        end: "2026-04-01T10:00:00.000Z",
      },
    });

    expect(view.bar?.step).toBe(7);
    expect(view.bar?.squares).toBe(13);
    expect(view.sentence).toContain("One square is 7 days.");
  });

  it("says when no drink was ever logged, and nothing while it loads", () => {
    expect(counterViewOf({ state: "no_data" }, NOW, EN)).toMatchObject({
      slots: [{ value: "–" }],
      bar: null,
      sentence: "No drink logged yet",
    });
    expect(counterViewOf(undefined, NOW, EN).sentence).toBe("");
  });
});

const weeksOf = (...drinks: readonly number[]) =>
  drinks.map((count, index) =>
    weekProgress({
      isoWeek: `2026-W${String(40 + index)}`,
      alcohol: {
        ...weekProgress().alcohol,
        drinks: count,
        alcoholFreeDays: 7 - Math.min(7, count),
      },
      drinksEnergy: {
        ...weekProgress().drinksEnergy,
        alcoholicKcal: count * 215,
      },
    }),
  );

const goals = (
  weeklyDrinkLimit: number | null,
  weeklyAlcoholFreeDays: number | null,
) => goalsSchema.parse({ weeklyDrinkLimit, weeklyAlcoholFreeDays });

describe("the lines over the weekly charts", () => {
  const average = { value: 3.94, periods: 17 };

  it("tell the limit, the weeks over it, this week and the average", () => {
    expect(
      drinksWeekLines(
        { weeks: weeksOf(8, 3, 9), goals: goals(7, null), average },
        EN,
      ),
    ).toEqual([
      "One dot is one drink. A full column is your limit of 7; 2 of 3 weeks went over it, in a stronger color.",
      "This week 9, 2 over your limit. 3.9 a week on average over 17 weeks.",
    ]);
    expect(
      drinksWeekLines(
        { weeks: weeksOf(2, 1), goals: goals(2, null), average: null },
        EN,
      ),
    ).toEqual([
      "One dot is one drink. Your limit is 2, kept in all 2 weeks.",
      "This week 1, 1 under your limit.",
    ]);
  });

  it("tell the target and the weeks that met it", () => {
    expect(
      freeDaysWeekLines(
        { weeks: weeksOf(1, 4, 0), goals: goals(null, 5), average: null },
        EN,
      ),
    ).toEqual([
      "Your target of 5, the line, is met in 2 of 3 weeks.",
      "This week 7.",
    ]);
  });

  it("wait for the goals before they say that none is set", () => {
    const lines = (known: boolean): string =>
      drinksWeekLines(
        {
          weeks: weeksOf(1),
          goals: known ? goals(null, null) : undefined,
          average: null,
        },
        EN,
      ).join(" ");

    expect(lines(false)).not.toContain("not set");
    expect(lines(true)).toContain("Weekly limit: not set.");
  });
});

describe("the charts in squares", () => {
  it("mark the weeks below the target, at the target, and the one in progress", () => {
    const { columns, step, rows } = freeDaysSquares(
      weeksOf(5, 1, 2),
      goals(null, 5),
      null,
      EN,
    );

    expect([step, rows]).toEqual([1, 7]);
    expect(columns.map(({ value, mark }) => [value, mark])).toEqual([
      [2, "free"],
      [6, "met"],
      [5, "stretch"],
    ]);
  });

  it("choose the energy of a square from the highest week", () => {
    expect(energySquares(weeksOf(3, 2), EN)).toMatchObject({
      step: 100,
      rows: 7,
    });
    expect(energySquares(weeksOf(34, 2), EN)).toMatchObject({
      step: 1000,
      rows: 8,
    });
  });

  it("give each day its amount, today in the strongest blue", () => {
    const days = [2, 9].map((quantity, index) =>
      toDaySummary(
        dayResponse(addDays(TODAY, index - 1), {
          drinks: [{ type: "water", quantity }],
        }),
      ),
    );
    const { columns, step, rows } = dailySquares("water", days, EN);

    expect([step, rows]).toEqual([250, 9]);
    expect(
      columns.map(({ label, valueText, mark }) => [label, valueText, mark]),
    ).toEqual([
      ["17 Nov", "50 cl", "met"],
      ["18 Nov", "2.25 L", "stretch"],
    ]);
  });
});

describe("the figures of the month", () => {
  it("tell more drinks from fewer", () => {
    const base = monthOfDrinks();
    const figureOf = (alcoholicDrinks: number) =>
      monthDrinksFigure(
        {
          ...base,
          changes: {
            ...base.changes,
            alcoholicDrinks,
            alcoholicDrinksFraction: alcoholicDrinks / 8,
          },
        },
        EN,
      ).chip;

    expect(figureOf(-2)).toMatchObject({ tone: "green", direction: "down" });
    expect(figureOf(4)).toEqual({
      text: "+4 drinks · +50 %",
      tone: "coral",
      direction: "up",
    });
    expect(figureOf(0)).toMatchObject({
      tone: "neutral",
      direction: undefined,
    });
  });

  it("name the best week only when it is one", () => {
    const chipOf = (...drinks: readonly number[]) =>
      monthFreeDaysFigure(monthOfDrinks(), weeksOf(...drinks), EN).chip?.text;

    expect(chipOf(3, 4, 5, 1)).toBe("6 this week, best in 4 weeks");
    expect(chipOf(1, 4, 5)).toBe("2 this week");
  });

  it("count the weight in squares of 0.1 kg, or more when it is heavy", () => {
    const light = weightRowsOf(monthOfDrinks(), EN);
    expect(light).toMatchObject({ square: "0.1 kg", complete: true });
    expect(
      light.rows.map(({ value, words, mark, squares }) => [
        value,
        words,
        mark,
        squares,
      ]),
    ).toEqual([
      ["−0.9 kg", "lost this month", "stretch", 9],
      ["−1.1 kg", "without alcohol", "met", 11],
      ["+0.4 kg", "next month at this pace", "drinks-two", 4],
    ]);

    const heavy = weightRowsOf(
      monthOfDrinks({
        weightImpact: {
          monthKg: 1.3,
          withoutAlcohol: { actualChangeKg: 0.6, withoutAlcoholChangeKg: -0.7 },
          nextMonth: { kg: 1.8, days: 31 },
        },
      }),
      EN,
    );
    expect(heavy.square).toBe("0.2 kg");
    expect(heavy.rows[0]).toMatchObject({
      words: "gained this month",
      mark: "drinks-two",
    });
    expect(
      weightRowsOf(
        monthOfDrinks({
          weightImpact: { monthKg: 0.2, withoutAlcohol: null, nextMonth: null },
        }),
        EN,
      ),
    ).toMatchObject({ rows: [], complete: false });
  });
});

describe("the matrix of a tab", () => {
  const history: readonly DaySummary[] = [
    {
      drinks: [
        { type: "beer", sizeMl: 500, quantity: 12, abvPercent: 5 } as const,
        { type: "water", quantity: 4 } as const,
      ],
    },
    {},
    { drinks: [{ type: "coffee", quantity: 2 } as const] },
  ].map((input, index) =>
    toDaySummary(dayResponse(addDays(TODAY, index - 2), input)),
  );

  it("holds the number of drinks, and the rest of the day in its box", () => {
    const { days, numbered, summaryOf } = tabMatrixOf(
      "alcohol",
      history,
      { ...COUNTING, lastDrinkDay: "2026-11-16" },
      EN,
    );

    expect(numbered).toBe(true);
    expect(
      days.map(({ mark, number, valueText, detail }) => [
        mark,
        number,
        valueText,
        detail,
      ]),
    ).toEqual([
      ["drinks-three", "12", "12 drinks", "1 L of water"],
      ["missing", undefined, "Not logged", undefined],
      ["stretch", undefined, "Alcohol-free", "Current stretch · 2 coffees"],
    ]);
    expect(summaryOf(days)).toBe(
      "3 days from 16 November to 18 November: 12 drinks on 1 day, 1 alcohol-free day, of which 1 in the current stretch. 1 day not logged.",
    );
  });

  it("reads the energy in grams of body weight on Weight", () => {
    const { days, titleFrom } = tabMatrixOf("weight", history, undefined, EN);

    expect(days[0]).toMatchObject({
      mark: "energy-four",
      valueText: "335 g",
      detail: "alcohol 335 g, soda 0 g",
    });
    expect(titleFrom(days[0])).toBe(
      "Body weight from alcohol and soda, every day since 16 November",
    );
  });
});

describe("the address of a tab", () => {
  it("is left out for the first one", () => {
    expect(addressedTab("alcohol")).toBeNull();
    expect(addressedTab("water")).toBe("water");
    expect(drinksTabOf(null)).toBe("alcohol");
    expect(drinksTabOf("soda")).toBe("energy");
  });
});
