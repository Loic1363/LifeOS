import {
  STATISTICS_DEFAULT_OUTCOMES,
  type StatisticsDifference,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  aftermathAnswer,
  bestDaysAnswer,
  driversAnswer,
  progressAnswer,
} from "../../../../test/reading-fixtures";
import { linkedStatistics } from "../../../../test/statistics-fixtures";
import { wordingOf } from "../../../style";
import { barPlace } from "../../../ui";
import { signedFigure } from "./insights-tab-summaries";
import {
  aftermathColumn,
  aftermathColumns,
  bestDayGroups,
  habitRows,
  progressDailyOf,
  progressPlotOf,
  progressView,
  weekAveragesOf,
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

describe("a difference that rounds to zero in Aftermath", () => {
  const difference = (value: number): StatisticsDifference => ({
    value,
    low: value - 1,
    high: value + 1,
    clear: false,
    text: String(value),
    intervalText: "",
  });

  it("reads 0, never −0 or +0, and keeps its sign otherwise", () => {
    const [row] = aftermathAnswer("severalAlcoholicDrinks", [
      "sleepScore",
    ]).rows;
    if (row === undefined) {
      throw new Error("The answer has a row");
    }
    const column = aftermathColumn(
      {
        ...row,
        cells: row.cells.map((cell, day) => ({
          ...cell,
          difference: difference([0.04, -0.04, -0.3, 0][day] ?? 0),
        })),
      },
      "3 or more alcoholic drinks",
      english,
    );

    expect(column.bars.map(({ text }) => text)).toEqual([
      "0",
      "0",
      "−0.3",
      "0",
    ]);
  });

  it("never signs a larger figure that its unit rounds to zero", () => {
    expect(signedFigure(-0.2, "sleepScore", english)).toBe("0");
    expect(signedFigure(0.2, "sleepScore", english)).toBe("0");
    expect(signedFigure(-9.2, "sleepScore", english)).toBe("−9");
    expect(signedFigure(3, "sleepScore", english)).toBe("+3");
  });
});

describe("the tiles of Progress in Studio", () => {
  const daily = progressDailyOf(linkedStatistics(null), progressAnswer());
  const view = progressView(progressAnswer(), english, daily);

  it("counts the better series among those compared", () => {
    expect([view.better, view.total]).toEqual([1, 21]);
    expect(view.headline).toBe(
      "of 21 series are better than in your first 14 days",
    );
  });

  it("gives no tile to a series with too few days and lists it in one line, in the order of the tiles", () => {
    expect(view.tiles.map(({ key }) => key)).not.toContain("weight");
    expect(view.tiles).toHaveLength(21);
    expect(view.waiting).toBe("Not enough days yet: Weight");
    expect(
      progressView(
        progressAnswer({
          areas: progressAnswer().areas.map((area) => ({
            ...area,
            series: area.series.map((series) => ({
              ...series,
              verdict:
                series.key === "sleepScore" || series.key === "steps"
                  ? "tooFewDays"
                  : series.verdict,
            })),
          })),
        }),
        english,
      ).waiting,
    ).toMatch(/^Not enough days yet: (\w+ ?)+, (\w+ ?)+, (\w+ ?)+$/);
    expect(
      progressView(
        progressAnswer({
          areas: progressAnswer().areas.map((area) => ({
            ...area,
            series: area.series.map((series) => ({
              ...series,
              verdict:
                series.verdict === "tooFewDays" ? "better" : series.verdict,
            })),
          })),
        }),
        english,
      ).waiting,
    ).toBeNull();
    expect(
      wordingOf("fr").messages.studioInsights.progress.notEnoughDays([
        "Poids",
        "Pas",
      ]),
    ).toBe("Pas encore assez de jours\u00a0: Poids, Pas");
  });

  it("keeps the verdict word and the color rule of each tile", () => {
    const stress = view.tiles.find(({ key }) => key === "stress");
    const sleep = view.tiles.find(({ key }) => key === "sleepScore");

    expect(stress).toMatchObject({ better: true, verdict: "Better" });
    expect(sleep).toMatchObject({ better: false, verdict: "Worse" });
    expect(view.tiles.every(({ verdict }) => verdict.length > 0)).toBe(true);
  });

  it("draws each tile from the daily series of the same period", () => {
    const sleep = view.tiles.find(({ key }) => key === "sleepScore");

    expect(sleep?.plot?.runs).toHaveLength(1);
    expect(sleep?.plot?.runs[0]).toHaveLength(90 - 3);
    expect(sleep?.plot?.first).toMatchObject({ from: 0, text: "40" });
    expect(sleep?.plot?.last).toMatchObject({ to: 1, text: "31" });
    expect(
      progressDailyOf(
        { ...linkedStatistics(null), from: "2026-10-01" },
        progressAnswer(),
      ),
    ).toBeNull();
    expect(progressView(progressAnswer(), english).tiles[0]?.plot).toBeNull();
  });
});

describe("the 7-day average of a Progress tile", () => {
  it("averages the present values of the last 7 days, from 4 of them", () => {
    expect(
      weekAveragesOf([
        1,
        2,
        3,
        null,
        5,
        6,
        7,
        8,
        null,
        null,
        null,
        null,
        null,
        9,
      ]),
    ).toEqual([
      null,
      null,
      null,
      null,
      11 / 4,
      17 / 5,
      24 / 6,
      31 / 6,
      29 / 5,
      26 / 4,
      26 / 4,
      null,
      null,
      null,
    ]);
  });

  it("places the series, the two windows of 14 days and their averages between the lowest and highest values", () => {
    const values = Array.from({ length: 29 }, (_, day) =>
      day === 20 ? null : 10 + day,
    );
    const plot = progressPlotOf(
      values,
      { average: 16.5, text: "16.5" },
      { average: 31.5, text: "31.5" },
    );
    const days = values.length - 1;

    expect(plot?.first).toMatchObject({ from: 0, to: 13 / days, text: "16.5" });
    expect(plot?.last).toMatchObject({ from: 15 / days, to: 1, text: "31.5" });
    expect(plot?.runs).toHaveLength(1);
    expect(plot?.runs[0]?.[0]).toEqual({
      across: 3 / days,
      up: expect.any(Number) as number,
    });
    const ups = (plot?.runs[0] ?? []).map(({ up }) => up);
    expect(Math.min(...ups)).toBeGreaterThan(0);
    expect(Math.max(...ups)).toBeLessThan(1);
    expect(plot?.last.level).toBeGreaterThan(plot?.first.level ?? 1);
  });

  it("draws nothing without any value, and no level for a window without an average", () => {
    expect(
      progressPlotOf(
        [null, null],
        { average: null, text: "–" },
        { average: null, text: "–" },
      ),
    ).toBeNull();
    expect(
      progressPlotOf(
        [4, 4, 4, 4],
        { average: null, text: "–" },
        { average: 4, text: "4" },
      )?.first.level,
    ).toBeNull();
  });
});
