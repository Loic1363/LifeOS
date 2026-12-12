import { describe, expect, it } from "vitest";
import { emptyPlanStatistics, planStatistics, timesA } from "./plan-samples";
import {
  goalCharts,
  isEmptyStatistics,
  overallKpis,
  statisticsRow,
  weekdayBars,
  weekdaySummary,
  weeklyBars,
  weeklySummary,
} from "./statistics-view";

const STATISTICS = planStatistics();

describe("the statistics of the routines", () => {
  it("are empty while nothing was done, declined or missed", () => {
    expect(isEmptyStatistics(emptyPlanStatistics())).toBe(true);
    expect(isEmptyStatistics(STATISTICS)).toBe(false);
  });

  it("head with the success, declined and missed rates, the best streak and the best weekday", () => {
    expect(
      overallKpis(STATISTICS).map((item) => [
        item.label,
        item.value,
        item.secondary,
      ]),
    ).toEqual([
      ["Success rate", "75 %", "30 of 40 kept"],
      ["Declined", "10 %", "4 skipped honestly"],
      ["Missed", "15 %", "6 passed with no action"],
      ["Best streak", "9", "5 postponed"],
      ["Kept best on", "Wednesday", "of the routines on fixed days"],
    ]);
    expect(
      overallKpis(emptyPlanStatistics()).map((item) => item.value),
    ).toEqual(["–", "–", "–", "0", "–"]);
  });

  it("stack what was done, declined and missed each week", () => {
    expect(
      weeklyBars(STATISTICS).map((bar) => [
        bar.label,
        bar.title,
        bar.value,
        bar.valueText,
      ]),
    ).toEqual([
      ["2 Nov", "Week of Mon 2 Nov", 6, "5 done · 1 declined · 0 missed"],
      ["9 Nov", "Week of Mon 9 Nov", 6, "4 done · 0 declined · 2 missed"],
      ["16 Nov", "Week of Mon 16 Nov", 2, "2 done · 0 declined · 0 missed"],
    ]);
    expect(
      weeklyBars(STATISTICS)[1]?.segments?.map((segment) => segment.value),
    ).toEqual([4, 0, 2]);
    expect(weeklySummary(STATISTICS)).toBe("30 of 40 kept over 12 weeks");
  });

  it("show what was kept on each weekday", () => {
    const bars = weekdayBars(STATISTICS);

    expect(bars.map((bar) => bar.label)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(bars[2]).toMatchObject({
      title: "Wednesday",
      value: 8,
      valueText: "8 of 8 kept",
    });
    expect(bars[0]?.segments?.map((segment) => segment.value)).toEqual([3, 2]);
    expect(weekdayBars(emptyPlanStatistics())[0]?.valueText).toBe(
      "Nothing planned",
    );
    expect(weekdaySummary(STATISTICS)).toBe("Kept best on Wednesday");
    expect(weekdaySummary(emptyPlanStatistics())).toBe(
      "No routine on fixed days was settled yet",
    );
  });

  it("chart each frequency against its target, and no routine on fixed days", () => {
    const [reading, ...others] = goalCharts(STATISTICS);

    expect(others).toEqual([]);
    expect(reading).toMatchObject({
      title: "Weekly reading",
      summary: "Reached in 1 of 2 weeks",
      note: "Reached in 1 of 2 weeks",
      limit: { value: 100, label: "Goal 100 pages" },
    });
    expect(
      reading?.bars.map((bar) => [bar.label, bar.title, bar.valueText]),
    ).toEqual([
      ["8 Nov", "Week ending Sun 8 Nov", "60 of 100 pages"],
      ["15 Nov", "Week ending Sun 15 Nov", "120 of 100 pages"],
    ]);
  });

  it("name the periods of a frequency by its rhythm: weeks, months, or periods of several weeks", () => {
    const [, reading] = STATISTICS.plans;
    if (reading === undefined) {
      throw new Error("The sample routine is missing");
    }
    const periods = [
      {
        periodStart: "2026-10-19",
        periodEnd: "2026-11-01",
        amount: 1,
        target: 1,
        state: "done" as const,
      },
      {
        periodStart: "2026-11-02",
        periodEnd: "2026-11-15",
        amount: 0,
        target: 1,
        state: "missed" as const,
      },
      {
        periodStart: "2026-11-16",
        periodEnd: "2026-11-29",
        amount: 0,
        target: 1,
        state: "planned" as const,
      },
    ];
    const chartOf = (
      rhythm: typeof reading.rhythm,
      status: typeof reading.status = "active",
    ) =>
      goalCharts({
        ...STATISTICS,
        plans: [
          {
            ...reading,
            id: 2,
            name: "Change the sheets",
            status,
            rhythm,
            periods,
          },
        ],
      })[0];

    expect(chartOf(timesA(1, "week", 2))).toMatchObject({
      key: 2,
      title: "Change the sheets",
      summary: "Reached in 1 of 2 periods",
      limit: { value: 1, label: "Goal 1 time" },
    });
    expect(
      chartOf(timesA(1, "week", 2))?.bars.map((bar) => [
        bar.title,
        bar.valueText,
      ]),
    ).toEqual([
      ["Period ending Sun 1 Nov", "1 of 1 time"],
      ["Period ending Sun 15 Nov", "0 of 1 time"],
      ["Period ending Sun 29 Nov", "0 of 1 time"],
    ]);
    expect(chartOf(timesA(1, "month"))).toMatchObject({
      summary: "Reached in 1 of 2 months",
    });
    expect(chartOf(timesA(1, "month"))?.bars[0]?.title).toBe(
      "Month ending Sun 1 Nov",
    );
    expect(chartOf(timesA(1), "archived")?.title).toBe(
      "Change the sheets (deleted)",
    );
    expect(
      goalCharts({
        ...STATISTICS,
        plans: [{ ...reading, periods: [] }],
      }),
    ).toEqual([]);
  });

  it("give one row per routine, and mark the deleted ones", () => {
    const [vacuum] = STATISTICS.plans;
    if (vacuum === undefined) {
      throw new Error("The sample plan is missing");
    }

    expect(statisticsRow(vacuum)).toEqual({
      id: 1,
      name: "Vacuum",
      tone: "home",
      category: "Home",
      rule: "Every Wednesday",
      archived: false,
      success: "75 %",
      declined: "8 %",
      missed: "17 %",
      settled: "12",
      streak: "3 now · 5 best",
    });
    expect(statisticsRow({ ...vacuum, status: "archived" }).archived).toBe(
      true,
    );
    expect(
      statisticsRow({
        ...vacuum,
        category: "other",
        name: "Stretching",
        rhythm: timesA(3),
      }),
    ).toMatchObject({
      name: "Stretching",
      tone: "neutral",
      category: "Other",
      rule: "3 times a week",
    });
  });
});
