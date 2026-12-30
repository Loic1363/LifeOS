import { STATISTICS_DEFAULT_OUTCOMES } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  aftermathAnswer,
  bestDaysAnswer,
  driversAnswer,
  progressAnswer,
} from "../../../../test/reading-fixtures";
import { wordingOf } from "../../../style";
import { barPlace, curveEnds, curvePath } from "../../../ui";
import {
  aftermathColumns,
  bestDayGroups,
  habitRows,
  progressView,
} from "./readings-studio-view";

const english = wordingOf("en");

describe("the habits of Drivers in Studio", () => {
  const rows = habitRows(driversAnswer("sleepScore"), english);

  it("puts every habit with values on one axis, without and with", () => {
    const rounded = (share: number): number => Math.round(share * 100) / 100;
    expect(
      rows.map(({ key, dumbbell }) => [
        key,
        dumbbell === null
          ? null
          : [rounded(dumbbell.without), rounded(dumbbell.with)],
      ]),
    ).toEqual([
      ["severalAlcoholicDrinks", [0.92, 0.08]],
      ["run", [0.92, 0.08]],
      ["outing", null],
      ["gymSession", null],
    ]);
  });

  it("gives the difference, its interval when clear, and its days", () => {
    expect(rows[0]).toMatchObject({
      label: "3 or more alcoholic drinks",
      difference: "−9 points",
      interval: "−12 to −6 points",
      days: "12 days",
      state: "clear",
    });
  });

  it("draws an uncertain line grey, with no interval, and says what is missing elsewhere", () => {
    expect(rows[1]).toMatchObject({
      difference: "+1 point",
      interval: null,
      state: "uncertain",
    });
    expect(rows[1]?.name).toBe(
      "A run: 62.1 with it, 71.3 without it, +1 point, uncertain",
    );
    expect(rows[2]).toMatchObject({
      difference: "Needs 2 more days with it",
      state: "waiting",
    });
  });

  it("names every row for a screen reader", () => {
    expect(rows[0]?.name).toBe(
      "3 or more alcoholic drinks: 62.1 with it, 71.3 without it, −9 points",
    );
  });
});

describe("the best days of Drivers in Studio", () => {
  it("keeps the groups of the Best days tab, each row in its series color", () => {
    const groups = bestDayGroups(bestDaysAnswer("mood"), english);

    expect(
      groups.map(({ key, rows }) => [key, rows.map(({ key: row }) => row)]),
    ).toEqual([["all", ["stress", "coffee"]]]);
    expect(groups[0]?.rows[0]).toMatchObject({
      color: "var(--color-area-heart-accent)",
      dumbbell: null,
      firstText: "28.4",
      secondText: "37.6",
      state: "clear",
    });
  });
});

describe("the columns of Aftermath in Studio", () => {
  const [column] = aftermathColumns(
    aftermathAnswer("severalAlcoholicDrinks", STATISTICS_DEFAULT_OUTCOMES),
    STATISTICS_DEFAULT_OUTCOMES,
    english,
  );

  it("gives four bars, the day and the three after, with their values", () => {
    expect(
      column?.bars.map(({ day, text, clear }) => [day, text, clear]),
    ).toEqual([
      ["Day", "−9", true],
      ["+1", "+1", false],
      ["+2", "–", false],
      ["+3", "–", false],
    ]);
    expect(column?.reach).toBeCloseTo(12.4);
  });

  it("says until when the outcome stays clear, and its baseline", () => {
    expect(column?.clearUntil).toBe("Clear until the trigger day");
    expect(column?.baseline).toBe("Baseline 71.3, 48 days");
    expect(column?.color).toBe("var(--color-area-sleep-accent)");
  });

  it("says when an outcome is measured together with the trigger", () => {
    const [together] = aftermathColumns(
      aftermathAnswer("shortNight", ["sleepScore"]),
      ["sleepScore"],
      english,
    );

    expect(together).toMatchObject({ together: true, bars: [] });
    expect(together?.baseline).toBe(
      'Not compared: measured together with "A night under 6 hours".',
    );
  });

  it("places a bar from zero, its whisker over the interval, its value beyond both", () => {
    const up = barPlace({ value: 4, low: 2, high: 6 }, 8);
    const down = barPlace({ value: -4, low: -6, high: -2 }, 8);

    expect(up.rises).toBe(true);
    expect(up.top + up.height).toBeCloseTo(0.5);
    expect(up.whiskerTop).toBeLessThan(up.top);
    expect(up.label).toBe(up.whiskerTop);
    expect(down.rises).toBe(false);
    expect(down.top).toBeCloseTo(0.5);
    expect(down.label).toBeCloseTo((down.whiskerTop ?? 0) + down.whiskerHeight);
    expect(barPlace({ value: 0, low: null, high: null }, 0).height).toBe(0);
  });
});

describe("the tiles of Progress in Studio", () => {
  const view = progressView(progressAnswer(), english);

  it("counts the better series among those compared", () => {
    expect([view.better, view.total]).toEqual([1, 21]);
    expect(view.headline).toBe(
      "of 21 series are better than in your first 14 days",
    );
  });

  it("draws each series from its first value to its last, in color when better", () => {
    const stress = view.tiles.find(({ key }) => key === "stress");
    const sleep = view.tiles.find(({ key }) => key === "sleepScore");
    const weight = view.tiles.find(({ key }) => key === "weight");

    expect(stress).toMatchObject({
      rises: false,
      better: true,
      verdict: "Better",
    });
    expect(sleep).toMatchObject({
      rises: false,
      better: false,
      verdict: "Worse",
    });
    expect(weight).toMatchObject({
      rises: null,
      better: false,
      verdict: "Too few days",
    });
    expect(view.tiles).toHaveLength(22);
  });

  it("draws a curve that goes up or down with the real direction, on a path of length one", () => {
    expect(curveEnds(true).end.y).toBeLessThan(curveEnds(true).start.y);
    expect(curveEnds(false).end.y).toBeGreaterThan(curveEnds(false).start.y);
    expect(curvePath(true)).toMatch(/^M \d+ \d+ C /);
  });
});
