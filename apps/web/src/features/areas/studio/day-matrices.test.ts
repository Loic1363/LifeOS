import type { AlcoholFreeStretchResponse, DayInput } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { dayResponse } from "../../../../test/fake-api";
import { addDays } from "../../../data";
import { toDaySummary } from "../../../data/queries/saved-day";
import type { Language } from "../../../language";
import { wordingOf } from "../../../style";
import { dayMatrixOf, type MatrixView } from "./day-matrices";

const TODAY = "2026-11-18";

const beer = (quantity: number) =>
  ({ type: "beer", sizeMl: 500, quantity, abvPercent: 5 }) as const;
const soda = { type: "soda", sizeMl: 250, quantity: 2 } as const;
const water = (quantity: number) => ({ type: "water", quantity }) as const;

const LOGGED: readonly DayInput[] = [
  { drinks: [water(4), beer(1)] },
  { drinks: [water(8), beer(4)] },
  {},
  { drinks: [water(2), soda] },
  { drinks: [{ type: "coffee", quantity: 2 }] },
];

const HISTORY = LOGGED.map((input, index) =>
  toDaySummary(dayResponse(addDays(TODAY, index + 1 - LOGGED.length), input)),
);

const STRETCH: AlcoholFreeStretchResponse = {
  state: "counting",
  currentStretchStart: "2026-11-15T20:00:00.000Z",
  countedFrom: "last_drink",
  lastDrinkDay: "2026-11-15",
  longestStretch: { start: "2026-11-15T20:00:00.000Z", end: null },
};

const figuresOf = (
  view: MatrixView,
  language: Language = "en",
  history = HISTORY,
) => dayMatrixOf(view, history, STRETCH, wordingOf(language));

const marksOf = (view: MatrixView): readonly string[] =>
  figuresOf(view).days.map(({ mark }) => mark);

const textsOf = (view: MatrixView): readonly string[] =>
  figuresOf(view).days.map(({ valueText }) => valueText);

describe("the day matrices", () => {
  it("give the drinks of each day, the free days and the days not logged", () => {
    expect(marksOf("drinks")).toEqual([
      "drinks-one",
      "drinks-three",
      "missing",
      "free",
      "free",
    ]);
    expect(textsOf("drinks")).toEqual([
      "1 drink",
      "4 drinks",
      "Not logged",
      "Alcohol-free",
      "Alcohol-free",
    ]);
  });

  it("tell the current stretch from the other free days", () => {
    expect(marksOf("alcohol-free")).toEqual([
      "drank",
      "drank",
      "missing",
      "stretch",
      "stretch",
    ]);
    expect(figuresOf("alcohol-free").days.at(-1)?.detail).toBe(
      "Current stretch",
    );
    const before = dayMatrixOf(
      "alcohol-free",
      HISTORY,
      { ...STRETCH, lastDrinkDay: "2026-11-17" },
      wordingOf("en"),
    );
    expect(before.days.map(({ mark }) => mark).slice(-2)).toEqual([
      "free",
      "stretch",
    ]);
    expect(
      dayMatrixOf(
        "alcohol-free",
        HISTORY,
        { state: "no_data" },
        wordingOf("en"),
      ).days.at(-1)?.mark,
    ).toBe("free");
  });

  it.each(["water", "coffee", "soda", "energy"] as const)(
    "tell a day without %s from a day that is not logged",
    (view) => {
      const marks = marksOf(view);
      expect(marks[2]).toBe("missing");
      expect(textsOf(view)[2]).toBe("Not logged");
      expect(marks.filter((mark) => mark === "zero").length).toBeGreaterThan(0);
      expect(marks.filter((mark) => mark === "missing")).toHaveLength(1);
    },
  );

  it("give the amounts their real value and a level", () => {
    expect(marksOf("water")).toEqual([
      "amount-two",
      "amount-four",
      "missing",
      "amount-one",
      "zero",
    ]);
    expect(textsOf("water")[1]).toBe("2 L");
    expect(textsOf("coffee").at(-1)).toBe("2 cups");
    expect(textsOf("soda")[3]).toBe("50 cl");
  });

  it("add the energy of alcohol and of soda, and give both parts", () => {
    const { days } = figuresOf("energy");

    expect(days[1]).toMatchObject({
      mark: "amount-four",
      valueText: "860 kcal",
      detail: "alcohol 860 kcal, soda 0 kcal",
    });
    expect(days[3]).toMatchObject({
      mark: "amount-one",
      valueText: "212 kcal",
      detail: "alcohol 0 kcal, soda 212 kcal",
    });
    expect(days[4]).toMatchObject({ mark: "zero", valueText: "0 kcal" });
    expect(days[4]?.detail).toBeUndefined();
  });

  it("start on the weekday of the first day and name it in the title", () => {
    const { firstRow, weekdays, titleFrom, days } = figuresOf("water");

    expect(firstRow).toBe(5);
    expect(weekdays).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(titleFrom(days[0])).toBe("Every day since 14 November");
    expect(figuresOf("energy").titleFrom(days[0])).toBe(
      "Energy from alcohol and soda, every day since 14 November",
    );
    const lastYear = [toDaySummary(dayResponse("2025-12-20", {})), ...HISTORY];
    const year = figuresOf("water", "en", lastYear);
    expect(year.titleFrom(year.days[0])).toBe(
      "Every day since 20 December 2025",
    );
  });

  it("sum up the days shown, not the hidden ones", () => {
    const summary = (view: MatrixView, from = 0): string => {
      const { days, summaryOf } = figuresOf(view);
      return summaryOf(days.slice(from));
    };

    expect(summary("drinks")).toBe(
      "5 days from 14 November to 18 November: 5 drinks on 2 days, 2 alcohol-free days. 1 day not logged.",
    );
    expect(summary("drinks", 3)).toBe(
      "2 days from 17 November to 18 November: 0 drinks on 0 days, 2 alcohol-free days.",
    );
    expect(summary("alcohol-free")).toBe(
      "5 days from 14 November to 18 November: 2 alcohol-free days, of which 2 in the current stretch, and 2 days with drinks. 1 day not logged.",
    );
    expect(summary("water")).toBe(
      "5 days from 14 November to 18 November: 3.5 L in all, on 3 of the 4 days logged, 2 L at most in a day. 1 day not logged.",
    );
    expect(figuresOf("water", "en", []).summaryOf([])).toBe(
      "No data in this period.",
    );
  });

  it("speak French", () => {
    const { titleFrom, days, summaryOf, weekdays } = figuresOf("drinks", "fr");

    expect(titleFrom(days[0])).toBe("Chaque jour depuis le 14 novembre");
    expect(weekdays[0]).toBe("lun.");
    expect(days[1]?.valueText.replace("\u00a0", " ")).toBe("4 verres");
    expect(summaryOf(days).replace(/[\u00a0\u202f]/g, " ")).toBe(
      "5 jours du 14 novembre au 18 novembre : 5 verres sur 2 jours, 2 jours sans alcool. 1 jour non noté.",
    );
  });
});
