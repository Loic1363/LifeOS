import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import { aftermathNotReady, aftermathSentence } from "./aftermath-wording.js";
import { HABIT_KEYS } from "./habits.js";
import {
  STATISTIC_SERIES_KEYS,
  type StatisticSeriesKey,
} from "./statistic-series.js";

type Effect = number | "uncertain" | "tooFewDays";

function rowOf(outcome: StatisticSeriesKey, effects: readonly Effect[]) {
  return {
    outcome,
    cells: effects.map((effect) => ({
      difference:
        effect === "tooFewDays"
          ? null
          : {
              value: effect === "uncertain" ? 1 : effect,
              low: -1,
              high: 2,
              clear: effect !== "uncertain",
            },
    })),
  };
}

const NOT = "uncertain";

function energyAfterARun(...effects: readonly Effect[]): string {
  return aftermathSentence("run", [rowOf("energy", effects)], "en");
}

describe("the sentence of Aftermath", () => {
  it("says until which day each outcome stays clear", () => {
    expect(
      aftermathSentence(
        "anyAlcoholicDrink",
        [
          rowOf("sleepScore", [-13, -6, NOT, NOT]),
          rowOf("restingHeartRate", [NOT, NOT, NOT, NOT]),
          rowOf("energy", [NOT, -1, NOT, NOT]),
          rowOf("mood", [NOT, NOT, "tooFewDays", "tooFewDays"]),
        ],
        "en",
      ),
    ).toBe(
      "Clear after any alcoholic drink: a lower sleep score until the second night and less energy until the next day. Nothing is clear for the other outcomes.",
    );
  });

  it("speaks of one other outcome, or of none", () => {
    const energy = rowOf("energy", [1, 1, 1, 1]);

    expect(aftermathSentence("run", [energy], "en")).toBe(
      "Clear after a run: more energy until the third day.",
    );
    expect(
      aftermathSentence(
        "run",
        [energy, rowOf("mood", [NOT, NOT, NOT, NOT])],
        "en",
      ),
    ).toBe(
      "Clear after a run: more energy until the third day. Nothing is clear for the other outcome.",
    );
  });

  it("stops at the first day that is not clear, or that turns the other way", () => {
    expect(energyAfterARun(1, NOT, 1, NOT)).toContain(
      "on the trigger day only",
    );
    expect(energyAfterARun(1, 1, -1, -1)).toContain(
      "more energy until the next day",
    );
  });

  it("says when a difference only starts later", () => {
    expect(energyAfterARun(NOT, NOT, NOT, -1)).toContain(
      "less energy only the third day",
    );
    expect(energyAfterARun(NOT, NOT, -1, -1)).toContain(
      "less energy only from the day after until the third day",
    );
  });

  it("says that nothing is clear", () => {
    expect(energyAfterARun(NOT, NOT, NOT, "tooFewDays")).toBe(
      "Nothing is clear yet after a run: no outcome shows a reliable difference.",
    );
  });

  it("says what it waits for, and leaves out an outcome that is not compared", () => {
    const together = { outcome: "sleepScore" as const, cells: [] };

    expect(
      aftermathSentence("run", [rowOf("mood", ["tooFewDays"])], "en"),
    ).toBe(aftermathNotReady("en"));
    expect(aftermathSentence("shortNight", [together], "en")).toBe(
      aftermathNotReady("en"),
    );
    expect(
      aftermathSentence(
        "shortNight",
        [together, rowOf("mood", [NOT, -1])],
        "en",
      ),
    ).toBe(
      "Clear after a night under 6 hours: a lower mood until the next day.",
    );
  });

  it("never gives a reason or advice", () => {
    const sentences = HABIT_KEYS.flatMap((trigger) =>
      STATISTIC_SERIES_KEYS.flatMap((outcome) =>
        [
          [-1, NOT],
          [1, 1],
          [NOT, NOT, 1],
          [NOT, NOT],
        ].map((effects) =>
          aftermathSentence(
            trigger,
            [rowOf(outcome, effects as Effect[])],
            "en",
          ),
        ),
      ),
    );

    expect(
      [aftermathNotReady("en"), ...sentences].filter((text) =>
        CAUSAL_OR_MEDICAL.test(text),
      ),
    ).toEqual([]);
  });
});
