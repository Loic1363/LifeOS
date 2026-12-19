import { describe, expect, it } from "vitest";
import { statisticsAnswer } from "../../../test/statistics-fixtures";
import {
  askedPeriodOf,
  isCutAtStart,
  periodInWords,
  periodLine,
  periodOptions,
} from "./insights-period";
import { englishWording } from "../../style";

const LAST_YEAR = { start: "2025-11-25" };

describe("the period asked in the address", () => {
  it("is 30, 90 or 365 days, otherwise the whole period since the start", () => {
    expect(["30", "90", "365", "60", "", null].map(askedPeriodOf)).toEqual([
      30,
      90,
      365,
      null,
      null,
      null,
    ]);
  });
});

describe("the period chooser", () => {
  it("ends with the start date, with its year when it is another one", () => {
    const labels = (changes = {}, span: "narrow" | "regular" = "regular") =>
      periodOptions(statisticsAnswer(null, changes), span, englishWording).map(
        ({ label }) => label,
      );

    expect(labels()).toEqual([
      "30 days",
      "90 days",
      "365 days",
      "Since 17 Sep",
    ]);
    expect(labels(LAST_YEAR, "narrow")).toEqual([
      "30 d",
      "90 d",
      "365 d",
      "Since 25 Nov 2025",
    ]);
    expect(
      periodOptions(undefined, "regular", englishWording).at(-1)?.label,
    ).toBe("Since the start");
  });
});

describe("the line of the period", () => {
  it("gives the dates and the number of days", () => {
    expect(periodLine(statisticsAnswer(30), englishWording)).toBe(
      "16 Nov to 15 Dec 2026, 30 days.",
    );
    expect(
      periodLine(
        statisticsAnswer(null, { from: "2025-11-25", days: 386 }),
        englishWording,
      ),
    ).toBe("25 Nov 2025 to 15 Dec 2026, 386 days.");
  });

  it("says when a quick period is cut at the start date", () => {
    expect(isCutAtStart(statisticsAnswer(365))).toBe(true);
    expect(isCutAtStart(statisticsAnswer(90))).toBe(false);
    expect(isCutAtStart(statisticsAnswer(null))).toBe(false);
    expect(periodLine(statisticsAnswer(365), englishWording)).toContain(
      "The period starts at your start date.",
    );
  });

  it("is said in words, since the start or over a number of days", () => {
    expect(periodInWords(statisticsAnswer(30), englishWording)).toBe(
      "over the last 30 days",
    );
    expect(periodInWords(statisticsAnswer(365), englishWording)).toBe(
      "since 17 Sep",
    );
    expect(
      periodInWords(statisticsAnswer(null, LAST_YEAR), englishWording),
    ).toBe("since 25 Nov 2025");
  });
});
