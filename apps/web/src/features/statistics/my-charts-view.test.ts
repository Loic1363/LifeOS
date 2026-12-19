import { describe, expect, it } from "vitest";
import {
  linkedStatistics,
  phasedNights,
} from "../../../test/statistics-fixtures";
import {
  readyMadeCharts,
  draftProblem,
  offeredCharts,
  type ChartDraft,
} from "./chart-draft";
import {
  cutToPeriod,
  movedIds,
  myChartView,
  seriesLooks,
} from "./my-charts-view";
import { englishWording } from "../../style";

const [SLEEP, WEIGHT] = readyMadeCharts(englishWording).map(
  ({ chart }) => chart,
);

function readyMade(chart: ChartDraft | undefined): ChartDraft {
  if (chart === undefined) {
    throw new Error("A ready-made chart is missing");
  }
  return chart;
}

describe("cutToPeriod", () => {
  it.each([30, 90, 365] as const)(
    "cuts the whole period to the days the API gives for %i days",
    (asked) => {
      const cut = cutToPeriod(phasedNights(null), asked);
      const { days, from, to } = phasedNights(asked);

      expect(cut).toMatchObject({ asked, days, from, to });
      expect(cut.series.every(({ values }) => values.length === days)).toBe(
        true,
      );
      expect(cut.series.every(({ averages }) => averages === null)).toBe(
        days <= 30,
      );
    },
  );
});

describe("myChartView", () => {
  it("stacks the sleep phases in four strengths of one area", () => {
    const view = myChartView(
      readyMade(SLEEP),
      phasedNights(null),
      englishWording,
    );

    expect(view.series.map(({ strength }) => strength)).toEqual([
      "first",
      "second",
      "third",
      "fourth",
    ]);
    expect(view.period).toBe("16 Nov to 15 Dec 2026, 30 days");
    expect(view.totalLabel).toBe("Total, awake included");
    expect(view.sharesScale).toBe(true);
    expect(view.noteAt("day")).toBe(
      "One bar per day: a day without a value has no bar. 1 night with a missing value is left out.",
    );
    expect(view.noteAt("week")).toContain(
      "One bar per week: the daily average.",
    );
  });

  it("says when the start date cuts the period", () => {
    const chart = { ...readyMade(WEIGHT), days: 365 as const };

    expect(myChartView(chart, phasedNights(null), englishWording).period).toBe(
      "17 Sep to 15 Dec 2026, 90 of 365 days",
    );
  });

  it("keeps daily values in bars, and averages in lines beyond 30 days", () => {
    const bars = myChartView(
      { title: "Steps", type: "bars", series: ["steps"], days: 90 },
      phasedNights(null),
      englishWording,
    );
    const lines = myChartView(
      readyMade(WEIGHT),
      phasedNights(null),
      englishWording,
    );

    expect(bars.series[0]?.averages).toBeNull();
    expect(lines.series[0]?.averages).toHaveLength(90);
    expect(lines.noteAt("day")).toContain("7-day averages");
    expect(lines.noteAt("day")).not.toContain("own scale");
  });

  it("gives lines of different units their own scales, and says so", () => {
    const view = myChartView(
      {
        title: "Both",
        type: "lines",
        series: ["alcoholicDrinks", "sleepScore"],
        days: 30,
      },
      linkedStatistics(null),
      englishWording,
    );

    expect(view.sharesScale).toBe(false);
    expect(view.noteAt("day")).toContain("own scale");
  });
});

describe("seriesLooks", () => {
  it("restarts in each area", () => {
    expect(
      seriesLooks(["mood", "energy", "steps"]).map(
        ({ area, pattern, strength }) => [area, pattern, strength],
      ),
    ).toEqual([
      ["neutral", "solid", "first"],
      ["neutral", "dashed", "second"],
      ["activity", "solid", "first"],
    ]);
  });
});

describe("movedIds", () => {
  const charts = [{ id: 4 }, { id: 7 }, { id: 2 }];

  it("swaps a chart with its neighbour, and stops at the ends", () => {
    expect(movedIds(charts, 7, -1)).toEqual([7, 4, 2]);
    expect(movedIds(charts, 7, 1)).toEqual([4, 2, 7]);
    expect(movedIds(charts, 4, -1)).toEqual([4, 7, 2]);
    expect(movedIds(charts, 2, 1)).toEqual([4, 7, 2]);
  });
});

describe("offeredCharts", () => {
  it("offers both at first, then the other one, then none beside a chart of your own", () => {
    const sleep = readyMade(SLEEP);
    const weight = readyMade(WEIGHT);
    const own: ChartDraft = { ...weight, series: ["steps"] };
    const offered = (...charts: readonly ChartDraft[]) =>
      offeredCharts(charts, englishWording).map(({ chart }) => chart.title);

    expect(offered()).toEqual(["Sleep", "Weight"]);
    expect(offered({ ...sleep, title: "Nights", days: 90 })).toEqual([
      "Weight",
    ]);
    expect(offered(weight, sleep)).toEqual([]);
    expect(offered(own)).toEqual([]);
  });
});

describe("draftProblem", () => {
  const draft: ChartDraft = {
    title: "Mine",
    type: "bars",
    series: ["steps"],
    days: 30,
  };

  it("is silent once the chart can be saved", () => {
    expect(draftProblem(draft, englishWording)).toBeNull();
    for (const { chart } of readyMadeCharts(englishWording)) {
      expect(draftProblem(chart, englishWording)).toBeNull();
    }
  });

  it("names what is missing or does not fit", () => {
    expect(draftProblem({ ...draft, title: "  " }, englishWording)).toBe(
      "Give the chart a title.",
    );
    expect(draftProblem({ ...draft, series: [] }, englishWording)).toBe(
      "Choose at least 1 series.",
    );
    expect(
      draftProblem(
        { ...draft, type: "stackedBars", series: ["deepSleep"] },
        englishWording,
      ),
    ).toBe("Choose at least 2 series.");
    expect(
      draftProblem({ ...draft, series: ["weight", "steps"] }, englishWording),
    ).toBe("Bars can't show Weight here. Untick or change the type.");
  });
});
