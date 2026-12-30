import type { StatisticsLink } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  COFFEE_LINK,
  DRINKS_LINK,
  statisticsSeries,
} from "../../../../test/statistics-fixtures";
import { wordingOf } from "../../../style";
import {
  chosenLinkOf,
  linkMatrixView,
  linkName,
  linkedSeries,
  pairKeyOf,
} from "./link-matrix-view";
import { lagOf, pairView, pairedValues, placedPoints } from "./pair-view";

const english = wordingOf("en");

const WEIGHT_LINK: StatisticsLink = {
  first: "weight",
  second: "alcoholicDrinks",
  direction: "together",
  strength: "clear",
  delay: "sameDay",
  days: 40,
  text: "More alcoholic drinks go with a higher weight",
  delayText: "the same day",
};

describe("the matrix of links", () => {
  it("keeps only the series with a link, in the order of the areas", () => {
    expect(linkedSeries([DRINKS_LINK, COFFEE_LINK, WEIGHT_LINK])).toEqual([
      "weight",
      "sleepScore",
      "sleepDuration",
      "alcoholicDrinks",
      "coffee",
    ]);
  });

  it("draws a lower triangle where each pair appears once", () => {
    const view = linkMatrixView(
      [DRINKS_LINK, COFFEE_LINK, WEIGHT_LINK],
      english,
    );

    expect(view?.rows.map(({ key }) => key)).toEqual([
      "sleepScore",
      "sleepDuration",
      "alcoholicDrinks",
      "coffee",
    ]);
    expect(view?.columns.map(({ key }) => key)).toEqual([
      "weight",
      "sleepScore",
      "sleepDuration",
      "alcoholicDrinks",
    ]);
    expect(view?.cells.map((row) => row.length)).toEqual([1, 2, 3, 4]);
    const keys = view?.cells.flat().map(({ key }) => key) ?? [];
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toHaveLength(10);
  });

  it("puts a dot only where a link is, with its direction and strength", () => {
    const view = linkMatrixView(
      [DRINKS_LINK, COFFEE_LINK, WEIGHT_LINK],
      english,
    );
    const dots = view?.cells.flat().filter(({ dot }) => dot !== null) ?? [];

    expect(
      dots.map(({ key, dot }) => [key, dot?.direction, dot?.strength]),
    ).toEqual([
      ["alcoholicDrinks|weight", "together", "clear"],
      ["alcoholicDrinks|sleepScore", "opposite", "strong"],
      ["coffee|sleepDuration", "opposite", "light"],
    ]);
  });

  it("brings the dots in diagonal by diagonal, from the nearest to the diagonal", () => {
    const view = linkMatrixView(
      [DRINKS_LINK, COFFEE_LINK, WEIGHT_LINK],
      english,
    );

    expect(
      view?.cells.map((row) => row.map(({ diagonal }) => diagonal)),
    ).toEqual([[0], [1, 0], [2, 1, 0], [3, 2, 1, 0]]);
  });

  it("colors each series with its area and names each dot for a screen reader", () => {
    const view = linkMatrixView([DRINKS_LINK], english);

    expect(view?.columns[0]?.color).toBe("var(--color-area-sleep-accent)");
    expect(
      linkName({ ...DRINKS_LINK, delay: "nextDay", days: 212 }, english),
    ).toBe(
      "Alcoholic drinks and Sleep score, opposite, next day, strong, 212 days",
    );
  });

  it("has no matrix without a link", () => {
    expect(linkMatrixView([], english)).toBeNull();
  });

  it("chooses the strongest link first, then the one picked while it exists", () => {
    const links = [DRINKS_LINK, COFFEE_LINK];

    expect(chosenLinkOf(links, null)).toBe(DRINKS_LINK);
    expect(chosenLinkOf(links, pairKeyOf("sleepDuration", "coffee"))).toBe(
      COFFEE_LINK,
    );
    expect(chosenLinkOf(links, pairKeyOf("weight", "steps"))).toBe(DRINKS_LINK);
    expect(chosenLinkOf([], null)).toBeNull();
  });
});

describe("the pair of a link", () => {
  it("pairs each value of the first series with the same day, or the next day, of the second", () => {
    const first = { values: [1, 2, null, 4] };
    const second = { values: [10, 20, 30, 40] };

    expect(pairedValues(first, second, 0)).toEqual([
      { day: 0, first: 1, second: 10 },
      { day: 1, first: 2, second: 20 },
      { day: 3, first: 4, second: 40 },
    ]);
    expect(pairedValues(first, second, 1)).toEqual([
      { day: 0, first: 1, second: 20 },
      { day: 1, first: 2, second: 30 },
    ]);
  });

  it("reads the lag from the timing the API gives", () => {
    expect(
      (
        [
          "sameDay",
          "followingDay",
          "nextDay",
          "nextNight",
          "oneDayLater",
        ] as const
      ).map(lagOf),
    ).toEqual([0, 0, 1, 1, 1]);
  });

  it("places the points between the lowest and highest values, without any other statistic", () => {
    expect(
      placedPoints([
        { day: 0, first: 2, second: 5 },
        { day: 1, first: 4, second: 5 },
        { day: 2, first: 3, second: 5 },
      ]),
    ).toEqual([
      { key: 0, across: 0, up: 0.5 },
      { key: 1, across: 1, up: 0.5 },
      { key: 2, across: 0.5, up: 0.5 },
    ]);
  });

  it("says only the direction and the timing, and gives strength, timing and days", () => {
    const series = [
      statisticsSeries("alcoholicDrinks", 4, (day) => day),
      statisticsSeries("sleepScore", 4, (day) => 80 - day),
    ];
    const view = pairView(
      { ...DRINKS_LINK, delay: "nextDay", days: 212 },
      series,
      english,
    );

    expect(view.sentence).toBe(
      "When one goes up, the other goes down, next day.",
    );
    expect(view.figures).toEqual([
      { label: "Strength", value: "Strong" },
      { label: "Timing", value: "next day" },
      { label: "Based on", value: "212 days" },
    ]);
    expect(view.points).toHaveLength(3);
    expect(view.second.color).toBe("var(--color-area-sleep-accent)");
    expect(view.upLabel).toBe("Sleep score, next day");
    expect(view.acrossLabel).toBe("Alcoholic drinks");
  });

  it("says that two series together rise and fall the same day", () => {
    expect(pairView(WEIGHT_LINK, [], english).sentence).toBe(
      "They rise and fall together, same day.",
    );
    expect(pairView(WEIGHT_LINK, [], english).upLabel).toBe("Alcoholic drinks");
  });
});
