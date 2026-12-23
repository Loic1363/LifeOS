import {
  goalsSchema,
  type AlcoholFreeStretchResponse,
  type AreaInsightsResponse,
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
import { MOST_CHIPS } from "../../../../ui";
import { drinksPerWeek } from "../drinks-figures";
import { counterViewOf } from "./alcohol-free-counter";
import { addressedTab, drinksTabOf } from "./drinks-tabs";
import { monthDrinksFigure, monthFreeDaysFigure } from "./month-figures";
import { dailySquares, energySquares, freeDaysSquares } from "./square-charts";
import { tabMatrixOf } from "./tab-matrices";
import { MOST_LINE_CHARACTERS, placedInsight, withDetail } from "./tab-insight";
import {
  drinksWeekChips,
  freeDaysWeekChips,
  withOverLimit,
} from "./week-chips";
import { weeklyChartOf } from "./weekly-amounts";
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
  it("shows two large units and a small one, one chip and the day it is matched", () => {
    const view = counter({});

    expect(view.slots.map(({ value, unit }) => value + unit)).toEqual([
      "8d",
      "0h",
    ]);
    expect(view.small).toMatchObject({ value: "00", unit: "min" });
    expect(view.bar).toMatchObject({ days: 8, step: 1, squares: 11 });
    expect(view.chips).toEqual([{ text: "Longest 11 d 0 h", tone: "neutral" }]);
    expect(view.line).toBe("You match it on Saturday 21 November at 12:00");
    const french = counter({}, "fr");
    expect(french.chips.map(({ text }) => plain(text))).toEqual([
      "Record 11 j 0 h",
    ]);
    expect(plain(french.line ?? "")).toBe(
      "Vous l’égalerez le samedi 21 novembre à 12:00",
    );
  });

  it("puts the dates of the longest stretch and the way to it in the box of the bar", () => {
    const { bar } = counter({});

    expect(bar?.box).toEqual({
      lead: "Longest 11 d 0 h · 1 to 12 Oct",
      value: "8 of 11 days",
      detail: undefined,
    });
    expect(bar?.reading).toBe("8 of 11 days · Longest 11 d 0 h · 1 to 12 Oct");
  });

  it("fills the bar when the stretch is the longest yet, and names a fresh start", () => {
    const longest = { start: COUNTING.currentStretchStart, end: null };

    expect(counter({ longestStretch: longest })).toMatchObject({
      bar: { days: 8, squares: 8 },
      chips: [{ text: "Longest yet", tone: "green" }],
      line: undefined,
    });
    expect(counter({ countedFrom: "fresh_start" }).chips).toEqual([
      { text: "Fresh start", tone: "neutral" },
    ]);
  });

  it("counts several days in a square when the longest stretch is long, and says so in the box", () => {
    const view = counter({
      longestStretch: {
        start: "2026-01-01T10:00:00.000Z",
        end: "2026-04-01T10:00:00.000Z",
      },
    });

    expect(view.bar?.step).toBe(7);
    expect(view.bar?.squares).toBe(13);
    expect(view.bar?.box.detail).toBe("1 square = 7 days");
  });

  it("says when no drink was ever logged, and nothing while it loads", () => {
    expect(counterViewOf({ state: "no_data" }, NOW, EN)).toMatchObject({
      slots: [{ value: "–" }],
      bar: null,
      chips: [],
      line: "No drink logged yet",
    });
    expect(counterViewOf(undefined, NOW, EN).line).toBeUndefined();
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

describe("the chips of the weekly charts", () => {
  const average = { value: 3.94, periods: 17 };
  const texts = (chips: readonly { readonly text: string }[]) =>
    chips.map(({ text }) => text);

  it("tell the limit against this week and the average with its period", () => {
    const over = drinksWeekChips(
      { weeks: weeksOf(8, 3, 9), goals: goals(7, null), average },
      EN,
    );
    expect(texts(over)).toEqual(["Limit 7 · 2 over", "Avg 3.9 · 17 wk"]);
    expect(over[0]?.tone).toBe("coral");
    expect(
      texts(
        drinksWeekChips(
          { weeks: weeksOf(2, 1), goals: goals(2, null), average: null },
          EN,
        ),
      ),
    ).toEqual(["Limit 2 · 1 left"]);
    expect(
      texts(
        drinksWeekChips(
          { weeks: weeksOf(2), goals: goals(2, null), average: null },
          EN,
        ),
      ),
    ).toEqual(["Limit 2 · at limit"]);
  });

  it("tell the target and the weeks that met it", () => {
    expect(
      texts(
        freeDaysWeekChips(
          { weeks: weeksOf(1, 4, 0), goals: goals(null, 5), average },
          EN,
        ),
      ),
    ).toEqual(["Target 5 · met 2 of 3", "Avg 3.9 · 17 wk"]);
    expect(
      texts(
        freeDaysWeekChips(
          { weeks: weeksOf(1, 4, 0), goals: goals(null, 5), average },
          wordingOf("fr"),
        ),
      ).map(plain),
    ).toEqual(["Objectif 5 · atteint 2 sur 3", "Moy. 3,9 · 17 sem."]);
  });

  it("wait for the goals before they say that none is set", () => {
    const chipsOf = (known: boolean) =>
      texts(
        drinksWeekChips(
          {
            weeks: weeksOf(1),
            goals: known ? goals(null, null) : undefined,
            average: null,
          },
          EN,
        ),
      );

    expect(chipsOf(false)).toEqual([]);
    expect(chipsOf(true)).toEqual(["No limit"]);
  });

  it("put the weeks over the limit in the box of each of them", () => {
    const columns = withOverLimit(
      drinksPerWeek(weeksOf(8, 3, 9), goals(7, null), null, EN).columns,
      7,
      EN,
    );

    expect(columns.map(({ detail }) => detail)).toEqual([
      "Over the limit · 2 of 3 weeks",
      undefined,
      "Over the limit · 2 of 3 weeks",
    ]);
  });
});

describe("the sentence of a chart", () => {
  const insightsOf = (
    text: string,
    rule: "record" | "average",
  ): AreaInsightsResponse => ({
    area: "drinks",
    date: TODAY,
    charts: [
      {
        chart: "alcoholicDrinks",
        exerciseId: null,
        insight: {
          text,
          parts: [{ text, figure: false }],
          tone: "good",
          rule,
          period: { kind: "week", key: "2026-W41" },
        },
      },
    ],
  });

  it("stays under the title when it is short and says what no chip says", () => {
    const placed = placedInsight(
      insightsOf("0 drinks last week, your fewest in 17 weeks", "record"),
      "alcoholicDrinks",
    );

    expect(placed.line).toBeDefined();
    expect(placed.boxText).toBeUndefined();
  });

  it("goes to the box of its column when it is long or tells an average", () => {
    const long = "x".repeat(MOST_LINE_CHARACTERS + 1);
    const average = placedInsight(
      insightsOf("In line with your 17-week average (4)", "average"),
      "alcoholicDrinks",
    );

    expect(
      placedInsight(insightsOf(long, "record"), "alcoholicDrinks"),
    ).toEqual({ line: undefined, markedKey: "2026-W41", boxText: long });
    expect(average.line).toBeUndefined();
    expect(
      withDetail(
        drinksPerWeek(weeksOf(1, 2), undefined, null, EN).columns,
        average.markedKey,
        average.boxText,
      ).map(({ detail }) => detail),
    ).toEqual([undefined, "In line with your 17-week average (4)"]);
  });
});

describe("the weekly charts of water, coffee and weight", () => {
  const weeks = [
    weekProgress({ isoWeek: "2026-W46", from: "2026-11-09", to: "2026-11-15" }),
    weekProgress({ isoWeek: "2026-W47", from: "2026-11-16", to: "2026-11-22" }),
  ];
  const history = [3, 4, 0, 5].map((quantity, index) =>
    toDaySummary(
      dayResponse(addDays("2026-11-14", index), {
        drinks:
          quantity === 0
            ? []
            : [
                { type: "water", quantity },
                { type: "coffee", quantity: 1 },
                { type: "beer", sizeMl: 500, quantity: 1, abvPercent: 5 },
              ],
      }),
    ),
  );

  it("add up each week from its days, with the average of the full weeks", () => {
    const chart = weeklyChartOf("water", { weeks, history, today: TODAY }, EN);

    expect(chart.title).toBe("Water per week");
    expect(
      chart.columns.map(({ value, valueText, detail, mark }) => [
        value,
        valueText,
        detail,
        mark,
      ]),
    ).toEqual([
      [1750, "1.75 L", "2 days logged", "met"],
      [1250, "1.25 L", "1 day logged", "stretch"],
    ]);
    expect(chart.chips.map(({ text }) => text)).toEqual([
      "Avg 1.75 L · 1 wk",
      "1 square = 1 L",
    ]);
  });

  it("count cups, and the alcohol of a week as body weight", () => {
    expect(
      weeklyChartOf("coffee", { weeks, history, today: TODAY }, EN).columns.map(
        ({ valueText }) => valueText,
      ),
    ).toEqual(["2 cups", "1 cup"]);
    const weight = weeklyChartOf(
      "weight",
      { weeks, history, today: TODAY },
      EN,
    );
    expect(weight.title).toBe("Alcohol as body weight per week");
    expect(weight.columns.map(({ valueLabel }) => valueLabel)).toEqual([
      "56",
      "28",
    ]);
    expect(weight.chips.length).toBeLessThanOrEqual(MOST_CHIPS);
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
      ).chips?.[0];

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
    const chipsOf = (...drinks: readonly number[]) =>
      monthFreeDaysFigure(monthOfDrinks(), weeksOf(...drinks), EN).chips?.map(
        ({ text }) => text,
      );

    expect(chipsOf(3, 4, 5, 1)).toEqual(["6 this week", "best in 4 weeks"]);
    expect(chipsOf(1, 4, 5)).toEqual(["2 this week"]);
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

    expect(days.at(-3)).toMatchObject({
      mark: "energy-four",
      valueText: "335 g",
      detail: "alcohol 335 g, soda 0 g",
    });
    expect(titleFrom(days[0])).toBe("Body weight every day since 16 November");
  });

  it("starts at the first day with an amount and shows twelve weeks at least", () => {
    const water = tabMatrixOf("water", history, undefined, EN);
    const coffee = tabMatrixOf("coffee", history, undefined, EN);

    expect(water.days).toHaveLength(80);
    expect(water.days[0]).toMatchObject({ key: "2026-08-31", mark: "missing" });
    expect(water.firstRow).toBe(0);
    expect(water.titleFrom(water.days[0])).toBe("Every day since 16 November");
    expect(coffee.titleFrom(coffee.days[0])).toBe(
      "Every day since 18 November",
    );
    expect(coffee.days.filter(({ mark }) => mark === "missing")).toHaveLength(
      79,
    );
    expect(coffee.summaryOf(coffee.days)).toContain(
      "from 18 November to 18 November",
    );
  });

  it("names in its title the first day shown when the width leaves out the first measured one", () => {
    const water = tabMatrixOf("water", history, undefined, EN);
    const weight = tabMatrixOf("weight", history, undefined, EN);

    expect(water.titleFrom(water.days.at(-1))).toBe(
      "Every day since 18 November",
    );
    expect(weight.titleFrom(weight.days.at(-2))).toBe(
      "Body weight every day since 17 November",
    );
    expect(water.titleFrom(water.days[40])).toBe("Every day since 16 November");
    expect(water.titleFrom(undefined)).toBe("Every day since 16 November");
  });

  it("keeps a long history from its first measured day", () => {
    const long = Array.from({ length: 120 }, (_, index) =>
      toDaySummary(
        dayResponse(addDays(TODAY, index - 119), {
          drinks: index < 20 ? [] : [{ type: "water", quantity: 1 } as const],
        }),
      ),
    );

    const { days } = tabMatrixOf("water", long, undefined, EN);
    expect(days).toHaveLength(100);
    expect(days.some(({ mark }) => mark === "missing")).toBe(false);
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
