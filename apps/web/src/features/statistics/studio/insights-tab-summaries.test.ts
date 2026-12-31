import {
  STATISTICS_DEFAULT_OUTCOMES,
  type StatisticsAftermathResponse,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  CROSSING,
  LOWER,
  aftermathAnswer,
  driversAnswer,
  fewDaysDrivers,
  progressAnswer,
} from "../../../../test/reading-fixtures";
import {
  COFFEE_LINK,
  DRINKS_LINK,
  ENOUGH_DAYS,
  TWELVE_DAYS,
} from "../../../../test/statistics-fixtures";
import { wordingOf } from "../../../style";
import {
  MOST_LINK_BARS,
  aftermathSummary,
  chartsSummary,
  driversSummary,
  lastClearDay,
  overviewSummary,
  progressSummary,
  relativeChange,
} from "./insights-tab-summaries";

const english = wordingOf("en");
const french = wordingOf("fr");

const CLEAR = { ...LOWER, clear: true };

function withClearDays(
  answer: StatisticsAftermathResponse,
  clearDays: readonly number[],
): StatisticsAftermathResponse {
  return {
    ...answer,
    rows: answer.rows.map((row, index) => ({
      ...row,
      cells: row.cells.map((cell, day) => ({
        ...cell,
        difference:
          index === 1 && clearDays.includes(day)
            ? CLEAR
            : { ...CROSSING, clear: false },
      })),
    })),
  };
}

describe("the Overview tab", () => {
  it("counts the links found and draws their strengths, strongest last", () => {
    const summary = overviewSummary(
      { links: [DRINKS_LINK, COFFEE_LINK], readiness: ENOUGH_DAYS },
      english,
    );

    expect(summary.value).toBe("2");
    expect(summary.unit).toBe("links found");
    expect(summary.bars.map(({ value, strong }) => [value, strong])).toEqual([
      [1, false],
      [3, true],
    ]);
  });

  it("keeps the 12 strongest links in its mini", () => {
    const links = Array.from({ length: 20 }, () => DRINKS_LINK);

    expect(
      overviewSummary({ links, readiness: ENOUGH_DAYS }, english).bars,
    ).toHaveLength(MOST_LINK_BARS);
  });

  it("says one link in the singular, and in French", () => {
    expect(
      overviewSummary({ links: [DRINKS_LINK], readiness: ENOUGH_DAYS }, french)
        .unit,
    ).toBe("lien trouvé");
  });

  it("shows a dash and the days still needed when the period is too short", () => {
    expect(
      overviewSummary({ links: [], readiness: TWELVE_DAYS }, english),
    ).toMatchObject({ value: "–", unit: "9 more days", bars: [] });
  });
});

describe("the Drivers tab", () => {
  it("shows the largest clear difference for the default measure, with its habit", () => {
    const summary = driversSummary(driversAnswer("sleepScore"), english);

    expect(summary.value).toBe("−9");
    expect(summary.unit).toBe("after 3+ drinks");
  });

  it("draws the differences from the largest down, the clear ones lit", () => {
    const summary = driversSummary(driversAnswer("sleepScore"), english);

    expect(summary.bars.map(({ key, strong }) => [key, strong])).toEqual([
      ["severalAlcoholicDrinks", true],
      ["run", false],
    ]);
    expect(summary.keep).toBe("first");
  });

  it("says no clear effect when no difference is clear", () => {
    const answer = driversAnswer("sleepScore", {
      habits: driversAnswer("sleepScore").habits.map((line) => ({
        ...line,
        difference: line.difference === null ? null : CROSSING,
      })),
    });

    expect(driversSummary(answer, english)).toMatchObject({
      value: "No clear effect",
      unit: "",
    });
  });

  it("shows a dash and the fewest days still needed by a habit", () => {
    expect(driversSummary(fewDaysDrivers("sleepScore"), english)).toMatchObject(
      { value: "–", unit: "7 more days" },
    );
  });
});

describe("the Aftermath tab", () => {
  const answer = aftermathAnswer(
    "severalAlcoholicDrinks",
    STATISTICS_DEFAULT_OUTCOMES,
  );

  it("counts the days until the outcomes of the default habit are no longer clear", () => {
    expect(aftermathSummary(answer, english)).toMatchObject({
      value: "1 day",
      unit: "to recover",
    });
    expect(aftermathSummary(withClearDays(answer, [0, 1]), english).value).toBe(
      "2 days",
    );
  });

  it("says 4+ days when the effect is still clear on the third day", () => {
    expect(aftermathSummary(withClearDays(answer, [3]), english).value).toBe(
      "4+ days",
    );
  });

  it("says no clear effect, with no number, when nothing is clear", () => {
    expect(aftermathSummary(withClearDays(answer, []), english)).toMatchObject({
      value: "No clear effect",
      unit: "",
    });
    expect(lastClearDay(withClearDays(answer, []).rows)).toBeNull();
  });

  it("draws the day-by-day difference of the first outcome", () => {
    expect(
      aftermathSummary(answer, english).bars.map(({ value, strong }) => [
        value,
        strong,
      ]),
    ).toEqual([
      [9.2, true],
      [1.4, false],
      [0, false],
      [0, false],
    ]);
  });

  it("shows a dash and the days still needed when too few", () => {
    expect(
      aftermathSummary(
        { ...answer, state: "tooFewDays", triggerDays: 2 },
        english,
      ),
    ).toMatchObject({ value: "–", unit: "3 more days" });
  });
});

describe("the Progress tab", () => {
  it("counts the series that are better among those it could compare", () => {
    const summary = progressSummary(progressAnswer(), english);

    expect(summary.value).toBe("1 of 21");
    expect(summary.unit).toBe("better");
  });

  it("sorts the mini by relative change and lights the better series", () => {
    const summary = progressSummary(progressAnswer(), english);
    const values = summary.bars.map(({ value }) => value);

    expect([...values].sort((left, right) => right - left)).toEqual(values);
    expect(summary.bars.filter(({ strong }) => strong)).toHaveLength(1);
    expect(
      relativeChange({
        first: { average: 40, days: 14 },
        last: { average: 31, days: 13 },
      }),
    ).toBeCloseTo(0.225);
  });

  it("shows a dash and the days remaining before it can compare", () => {
    expect(
      progressSummary(
        progressAnswer({ state: "tooFewDays", daysRemaining: 6, areas: [] }),
        english,
      ),
    ).toMatchObject({ value: "–", unit: "6 more days" });
  });
});

describe("the My charts tab", () => {
  it("counts the charts and draws one neutral bar per chart", () => {
    const summary = chartsSummary(
      [
        { id: 1, series: ["sleepScore", "alcoholicDrinks"] },
        { id: 2, series: ["weight"] },
      ],
      english,
    );

    expect(summary).toMatchObject({ value: "2", unit: "charts" });
    expect(summary.bars.map(({ value, strong }) => [value, strong])).toEqual([
      [2, false],
      [1, false],
    ]);
  });
});
