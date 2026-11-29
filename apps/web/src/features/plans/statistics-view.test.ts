import { describe, expect, it } from "vitest";
import { emptyPlanStatistics, planStatistics } from "./plan-samples";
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

describe("the statistics of the plans", () => {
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
      ["Kept best on", "Wednesday", "of the scheduled plans"],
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
      "No scheduled plan was settled yet",
    );
  });

  it("chart each period goal against its target", () => {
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

  it("give one row per plan, and mark the deleted ones", () => {
    const [vacuum] = STATISTICS.plans;
    if (vacuum === undefined) {
      throw new Error("The sample plan is missing");
    }

    expect(statisticsRow(vacuum)).toEqual({
      id: 1,
      name: "Vacuum",
      tone: "home",
      category: "Home",
      rule: "Every 7 days, give or take 2",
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
  });
});
