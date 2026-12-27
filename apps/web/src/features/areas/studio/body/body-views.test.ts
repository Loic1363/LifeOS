import { describe, expect, it } from "vitest";
import {
  BODY_START,
  BODY_TODAY,
  bodyData,
  datesFrom,
  daySummary,
  noPlanResponse,
  planResponse,
  steadyWeights,
  weighIn,
} from "../../../../../test/body-tab-fixtures";
import { addDays, isoWeekdayOf } from "../../../../data";
import { englishWording, wordingOf } from "../../../../style";
import { bodyTabSummaryOf } from "./body-tab-summaries";
import { BODY_TABS, addressedBodyTab, bodyTabOf } from "./body-tabs";
import {
  calendarDateOf,
  milestonesOf,
  trendOn,
  weighInsOf,
} from "./body-trend";
import {
  longestRunOf,
  monthWeighInsOf,
  morningFigureOf,
  morningPairsOf,
  patternCountsOf,
  patternFiguresOf,
  weekdayBarRoleOf,
  weekdayBarsOf,
  weekdayDifferencesOf,
  weekdayExtremesOf,
  weighInMatrixOf,
} from "./patterns-view";
import {
  journeyRingOf,
  paceOf,
  planFiguresOf,
  planTimelineOf,
  weekBarRoleOf,
  weekChangesOf,
  weeklyBarsOf,
} from "./plan-tab-view";
import {
  chartTicksOf,
  milestonePlaceOf,
  milestonesWithin,
  trendChangeOf,
  weightChartOf,
  weightScaleOf,
  weightStripOf,
} from "./weight-tab-view";

const wording = englishWording;
const DATA = bodyData();
const NO_WEIGHT = bodyData({
  weights: [],
  plan: planResponse({
    journey: {
      startDate: null,
      startWeightKg: null,
      latestDate: null,
      latestWeightKg: null,
      targetWeightKg: 85,
      progress: null,
    },
    status: null,
    trend: {
      position: null,
      kgPerWeek: null,
      projectedDate: null,
      daysFromTargetDate: null,
      points: [],
    },
  }),
});
const ONE_WEIGHT = bodyData({ weights: [weighIn(BODY_TODAY, 91.4)] });
const NO_PLAN = bodyData({ plan: noPlanResponse() });

describe("the Body tabs", () => {
  it("opens Weight first and gives Plan and Patterns their address", () => {
    expect(BODY_TABS).toEqual(["weight", "plan", "patterns"]);
    expect(bodyTabOf(null)).toBe("weight");
    expect(bodyTabOf("plan")).toBe("plan");
    expect(bodyTabOf("unknown")).toBe("weight");
    expect(addressedBodyTab("weight")).toBeNull();
    expect(addressedBodyTab("patterns")).toBe("patterns");
  });
});

describe("the trend", () => {
  it("averages the real weigh-ins of the 7 days ending each day and leaves the estimated ones out", () => {
    const weighIns = weighInsOf([
      weighIn("2026-12-10", 90),
      weighIn("2026-12-12", 92),
      weighIn("2026-12-13", 99, true),
      weighIn("2026-12-16", 91),
    ]);

    expect(trendOn(weighIns, "2026-12-16")).toBe(91);
    expect(trendOn(weighIns, "2026-12-17")).toBe(91.5);
    expect(trendOn(weighIns, "2026-12-13")).toBe(91);
    expect(trendOn(weighIns, "2026-12-09")).toBeNull();
  });

  it("breaks after 7 days without a weigh-in", () => {
    const weighIns = weighInsOf([
      weighIn("2026-12-01", 90),
      weighIn("2026-12-12", 91),
    ]);

    expect(trendOn(weighIns, "2026-12-07")).toBe(90);
    expect(trendOn(weighIns, "2026-12-08")).toBeNull();
    expect(trendOn(weighIns, "2026-12-12")).toBe(91);
  });

  it("measures the change over 30 days on the trend, and gives none when either end is missing", () => {
    expect(trendChangeOf(weighInsOf(DATA.weights), BODY_TODAY)).toBeCloseTo(
      -30 * (4 / 106),
      1,
    );
    const gap = DATA.weights.filter(
      (weight) =>
        weight.date < addDays(BODY_TODAY, -40) ||
        weight.date > addDays(BODY_TODAY, -25),
    );
    expect(trendChangeOf(weighInsOf(gap), BODY_TODAY)).toBeNull();
    expect(trendChangeOf(weighInsOf([]), BODY_TODAY)).toBeNull();
  });

  it("turns a Date back into its calendar day", () => {
    expect(calendarDateOf(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("the milestones", () => {
  const falling = weighInsOf(
    steadyWeights("2026-11-01", "2026-11-30", 95.4, -0.2),
  );

  it("marks the first day the trend goes under each whole kilogram below the start", () => {
    const milestones = milestonesOf(falling, "2026-11-01", 95.4, "2026-11-30");

    expect(milestones.map((milestone) => milestone.kg)).toEqual([
      95, 94, 93, 92, 91,
    ]);
    for (const milestone of milestones) {
      const trend = trendOn(falling, milestone.date) ?? 0;
      const before = trendOn(falling, addDays(milestone.date, -1)) ?? 99;
      expect(trend).toBeLessThan(milestone.kg);
      expect(before).toBeGreaterThanOrEqual(milestone.kg);
    }
  });

  it("starts one kilogram lower when the start weight is a whole kilogram", () => {
    expect(milestonesOf(falling, "2026-11-01", 95, "2026-11-30")[0]?.kg).toBe(
      94,
    );
  });

  it("gives every kilogram crossed on one day its milestone", () => {
    const weighIns = weighInsOf([
      weighIn("2026-11-01", 95.2),
      weighIn("2026-11-10", 92.6),
    ]);

    expect(milestonesOf(weighIns, "2026-11-01", 95.2, "2026-11-12")).toEqual([
      { date: "2026-11-10", kg: 95 },
      { date: "2026-11-10", kg: 94 },
      { date: "2026-11-10", kg: 93 },
    ]);
  });

  it("never marks a kilogram twice when the trend goes back up", () => {
    const weighIns = weighInsOf([
      weighIn("2026-11-01", 94.8),
      weighIn("2026-11-10", 95.6),
      weighIn("2026-11-20", 94.6),
    ]);

    expect(milestonesOf(weighIns, "2026-11-01", 95.4, "2026-11-25")).toEqual([
      { date: "2026-11-01", kg: 95 },
    ]);
  });

  it("keeps the milestones of the period shown, its first and last days included", () => {
    const all = milestonesWithin(DATA, BODY_START, BODY_TODAY);
    const first = all[1];
    expect(first).toBeDefined();
    if (first === undefined) {
      return;
    }

    expect(milestonesWithin(DATA, first.date, BODY_TODAY)[0]?.kg).toBe(
      first.kg,
    );
    expect(
      milestonesWithin(DATA, addDays(first.date, 1), BODY_TODAY).map(
        ({ kg }) => kg,
      ),
    ).not.toContain(first.kg);
    expect(milestonesWithin(DATA, BODY_START, first.date).at(-1)?.kg).toBe(
      first.kg,
    );
  });

  it("draws only the milestones inside the period, each on the weight line", () => {
    const chart = weightChartOf(DATA, "All", wording).input;
    const all = chart.milestones;
    const recent = weightChartOf(DATA, "30D", wording).input.milestones;
    const weightOn = (date: Date): number | null =>
      chart.days.find((each) => each.date.getTime() === date.getTime())
        ?.weight ?? null;

    expect(all.map((milestone) => milestone.label)).toEqual([
      "95",
      "94",
      "93",
      "92",
    ]);
    expect(recent.length).toBeLessThan(all.length);
    for (const milestone of all) {
      expect(milestone.text).toBe(
        `Under ${milestone.label} kg for the first time`,
      );
      expect(milestone.on.getTime()).toBeLessThanOrEqual(
        milestone.date.getTime(),
      );
      expect(milestone.value).toBe(weightOn(milestone.on));
    }
  });

  it("puts a badge on the weigh-in of its day, else on the nearest earlier weigh-in, else on the trend", () => {
    const weighIns = weighInsOf([
      weighIn("2026-11-01", 95.6),
      weighIn("2026-11-03", 95.2),
      weighIn("2026-11-06", 94.6),
    ]);

    expect(milestonePlaceOf(weighIns, "2026-11-03", "2026-11-01")).toEqual({
      date: "2026-11-03",
      kg: 95.2,
    });
    expect(milestonePlaceOf(weighIns, "2026-11-05", "2026-11-01")).toEqual({
      date: "2026-11-03",
      kg: 95.2,
    });
    expect(milestonePlaceOf(weighIns, "2026-11-05", "2026-11-04")).toEqual({
      date: "2026-11-05",
      kg: trendOn(weighIns, "2026-11-05"),
    });
    expect(milestonePlaceOf(weighIns, "2026-11-20", "2026-11-15")).toBeNull();
  });

  it("are counted from the start of the journey, a fresh start inside the period only adding its marker", () => {
    const fresh = bodyData({ freshStartDate: "2026-11-02" });
    const chart = weightChartOf(fresh, "All", wording).input;

    expect(chart.freshStart?.label).toBe("Fresh start");
    expect(chart.freshStart?.date.getDate()).toBe(2);
    expect(chart.milestones).toEqual(
      weightChartOf(DATA, "All", wording).input.milestones,
    );
    expect(weightChartOf(fresh, "30D", wording).input.freshStart).toBeNull();
  });
});

describe("the Weight tab", () => {
  it("shows the latest weight, its change on the trend, the loss, what is left and the plan", () => {
    const [latest, lost, toGo, plan] = weightStripOf(DATA, wording);

    expect(latest).toMatchObject({ value: "91.4", unit: "kg" });
    expect(latest?.toned?.tone).toBe("better");
    expect(latest?.toned?.lead).toMatch(/^−1\.\d kg$/);
    expect(latest?.toned?.rest).toBe("in 30 days");
    expect(lost).toMatchObject({
      label: "Lost since the start",
      value: "4",
      note: "from 95.4 kg",
    });
    expect(toGo).toMatchObject({ value: "6.4", note: "target 85 kg" });
    expect(plan).toMatchObject({ value: "On track", note: "28 weeks left" });
  });

  it("writes a gain against the plan in the neutral tone with its sign", () => {
    const rising = bodyData({
      weights: steadyWeights(BODY_START, BODY_TODAY, 91, 0.01),
    });

    expect(weightStripOf(rising, wording)[0]?.toned).toMatchObject({
      lead: "+0.3 kg",
      tone: "worse",
    });
  });

  it("has dashes and no change without a weight, and no change with a single weight", () => {
    const empty = weightStripOf(NO_WEIGHT, wording);
    expect(empty[0]).toMatchObject({
      value: "–",
      note: "No trend 30 days ago",
    });
    expect(empty[1]?.value).toBe("–");
    expect(weightStripOf(ONE_WEIGHT, wording)[0]).toMatchObject({
      value: "91.4",
      note: "No trend 30 days ago",
    });
  });

  it("says when there is no plan or the target date has passed", () => {
    expect(weightStripOf(NO_PLAN, wording)[3]).toMatchObject({
      value: "No weight plan",
      note: "Set your goals",
    });
    expect(weightStripOf(NO_PLAN, wording)[2]).toMatchObject({
      value: "–",
      note: "No target",
    });
    const passed = bodyData({
      plan: planResponse({
        plan: {
          startDate: BODY_START,
          startWeightKg: 95,
          targetDate: "2026-12-01",
          targetWeightKg: 85,
        },
        headline: { code: "behind_plan", tone: "negative" },
      }),
    });
    expect(weightStripOf(passed, wording)[3]).toMatchObject({
      value: "Behind plan",
      note: "Target date passed",
    });
  });

  it("draws the corridor, the target, the start, today and the projection on All, without the projection on 30 days", () => {
    const all = weightChartOf(DATA, "All", wording);
    const month = weightChartOf(DATA, "30D", wording);

    expect(all.title).toBe("Since Sep 2026");
    expect(month.title).toBe("Last 30 days");
    expect(all.input.band.length).toBe(3);
    expect(all.input.target?.label).toBe("Target 85 kg · 30 Jun 2027");
    expect(all.input.start?.label).toBe("Start 95.4 kg");
    expect(all.input.projection.length).toBe(3);
    expect(all.input.arrival?.label).toBe("at this pace · May 2027");
    expect(month.input.projection).toEqual([]);
    expect(month.input.arrival).toBeNull();
    expect(all.input.today.getDate()).toBe(16);
    expect(all.empty).toBe(false);
  });

  it("gives each day its weight or why there is none, the trend and the corridor", () => {
    const withEstimate = bodyData({
      weights: [
        ...DATA.weights.filter((weight) => weight.date !== "2026-12-14"),
        weighIn("2026-12-14", 91.9, true),
      ],
    });
    const days = weightChartOf(withEstimate, "30D", wording).input.days;
    const byKey = new Map(days.map((day) => [day.key, day]));
    const estimated = byKey.get("2026-12-14");
    const notWeighed = days.find(
      (day) =>
        day.key <= BODY_TODAY &&
        day.estimated === null &&
        day.lines[0] === "Not weighed",
    );

    expect(estimated?.estimated).toBe(91.9);
    expect(estimated?.weight).toBe(91.9);
    expect(notWeighed?.weight).toBeNull();
    expect(byKey.get(BODY_TODAY)?.weight).toBe(91.4);
    expect(days.filter((day) => day.key > BODY_TODAY).length).toBe(0);
    expect(estimated?.lines[0]).toBe("Estimated 91.9 kg");
    expect(estimated?.lines[1]).toMatch(/^Trend 91\.\d kg$/);
    expect(estimated?.lines[2]).toMatch(/^Plan \d+(\.\d)?–\d+(\.\d)? kg$/);
    expect(notWeighed).toBeDefined();
    expect(byKey.get(BODY_TODAY)?.lines[0]).toBe("91.4 kg");
  });

  it("leaves the line empty without a weight or with a single one", () => {
    expect(weightChartOf(NO_WEIGHT, "All", wording).empty).toBe(true);
    expect(weightChartOf(ONE_WEIGHT, "All", wording).empty).toBe(true);
    expect(weightChartOf(NO_WEIGHT, "All", wording).summary).toBe(
      "Log weights on a few days to see the trend",
    );
  });

  it("keeps whole kilograms on the scale and labels Mondays on 30 days and months on a year", () => {
    expect(weightScaleOf([91.3, 93.8], wording)).toMatchObject({
      low: 90,
      high: 95,
    });
    expect(weightScaleOf([80, 100], wording)).toMatchObject({
      low: 78,
      high: 102,
    });
    expect(weightScaleOf([80, 100], wording).ticks[1]?.value).toBe(80);
    const mondays = chartTicksOf("30D", "2026-11-17", BODY_TODAY, wording);
    expect(mondays.every((tick) => tick.date.getDay() === 1)).toBe(true);
    const months = chartTicksOf("1Y", "2025-12-17", "2027-03-01", wording);
    expect(months[0]?.label).toBe("Jan");
    expect(months.every((tick) => tick.date.getDate() === 1)).toBe(true);
  });
});

describe("the Plan tab", () => {
  it("fills the ring with the share of the journey done", () => {
    expect(journeyRingOf(DATA, wording)).toMatchObject({
      fraction: 0.4,
      value: "40 %",
      detail: "4 of 10.4 kg",
    });
    expect(journeyRingOf(NO_PLAN, wording)).toMatchObject({
      fraction: null,
      value: "–",
    });
  });

  it("compares the current pace with the needed one", () => {
    const pace = paceOf(DATA, wording);

    expect(pace.bars.map((bar) => [bar.valueLabel, bar.mark])).toEqual([
      ["−0.3", "area-three"],
      ["−0.22", "neutral"],
    ]);
    expect(pace.bars[0]?.share).toBe(1);
    expect(pace.line).toBe("Faster than needed by 0.08 kg a week");
    const slow = bodyData({
      plan: planResponse({
        trend: { ...planResponse().trend, kgPerWeek: -0.1 },
      }),
    });
    expect(paceOf(slow, wording).line).toBe(
      "Slower than needed by 0.12 kg a week",
    );
  });

  it("says when the target date has passed or the weights are too few", () => {
    const passed = bodyData({
      plan: planResponse({
        status: {
          date: BODY_TODAY,
          weightKg: 91.4,
          fastKg: 90.5,
          slowKg: 92.6,
          position: "behind",
          requiredKgPerWeek: null,
        },
      }),
    });
    expect(paceOf(passed, wording).line).toBe("Target date passed");
    const few = bodyData({
      plan: planResponse({
        trend: { ...planResponse().trend, kgPerWeek: null },
      }),
    });
    expect(paceOf(few, wording).line).toBe("Not enough weights");
  });

  it("shows what is left, the target date and the arrival at this pace", () => {
    expect(planFiguresOf(DATA, wording)).toEqual([
      { label: "To go", value: "6.4", unit: "kg", note: "target 85 kg" },
      { label: "Target date", value: "30 Jun", note: "28 weeks left" },
      { label: "At this pace", value: "May", note: "2027 · 4 weeks early" },
    ]);
    expect(planFiguresOf(NO_PLAN, wording)[0]?.value).toBe("–");
  });

  it("measures the trend over each of 14 weeks and lights the weeks at the needed pace", () => {
    const weeks = weekChangesOf(DATA);
    const bars = weeklyBarsOf(DATA, wording);

    expect(weeks).toHaveLength(14);
    expect(weeks.at(-1)?.current).toBe(true);
    expect(isoWeekdayOf(weeks[0]?.monday ?? "")).toBe(1);
    expect(
      bars.bars.filter((bar) => bar.role === "accent").length,
    ).toBeGreaterThan(0);
    for (const bar of bars.bars) {
      if (bar.value !== null) {
        expect(bar.role).toBe(bar.value <= -0.22 ? "accent" : "neutral");
      }
    }
    expect(bars.bars.at(-1)?.valueText).toMatch(/in progress$/);
  });

  it("leaves a week without a trend empty, and every week neutral without a needed pace", () => {
    const gap = bodyData({
      weights: DATA.weights.filter(
        (weight) => weight.date < "2026-11-02" || weight.date > "2026-11-22",
      ),
    });
    expect(
      weeklyBarsOf(gap, wording).bars.some((bar) => bar.value === null),
    ).toBe(true);
    expect(
      weeklyBarsOf(NO_PLAN, wording).bars.every(
        (bar) => bar.role === "neutral",
      ),
    ).toBe(true);
    expect(weeklyBarsOf(NO_WEIGHT, wording).empty).toBe(true);
  });

  it("lights a week at the needed pace or faster, and leaves a slower, a missing or a plan-less week grey", () => {
    expect(weekBarRoleOf(-0.22, DATA.plan)).toBe("accent");
    expect(weekBarRoleOf(-0.8, DATA.plan)).toBe("accent");
    expect(weekBarRoleOf(-0.21, DATA.plan)).toBe("neutral");
    expect(weekBarRoleOf(0.3, DATA.plan)).toBe("neutral");
    expect(weekBarRoleOf(null, DATA.plan)).toBe("neutral");
    expect(weekBarRoleOf(-0.8, NO_PLAN.plan)).toBe("neutral");
  });

  it("lists the start, today, the arrival and the target", () => {
    expect(planTimelineOf(DATA, wording)).toEqual([
      {
        key: "start",
        label: "Start",
        date: "1 Sep 2026",
        value: "95.4 kg",
        kind: "past",
      },
      {
        key: "today",
        label: "Today",
        date: "16 Dec 2026",
        value: "91.4 kg",
        kind: "now",
      },
      {
        key: "arrival",
        label: "At this pace",
        date: "30 May 2027",
        value: "85 kg",
        kind: "ahead",
      },
      {
        key: "target",
        label: "Target",
        date: "30 Jun 2027",
        value: "85 kg",
        kind: "goal",
      },
    ]);
  });
});

function pairedData(afterPairs: number, otherPairs: number) {
  const days = datesFrom("2026-11-01", BODY_TODAY);
  const drinking = new Set(
    days.slice(0, afterPairs * 2).filter((_, i) => i % 2 === 0),
  );
  const weights = days.flatMap((date, index) => {
    const pairIndex = Math.floor(index / 2);
    const inAfter = index < afterPairs * 2;
    const inOther =
      index >= afterPairs * 2 && index < (afterPairs + otherPairs) * 2;
    if (!inAfter && !inOther) {
      return [];
    }
    const base = 92 - pairIndex * 0.05;
    return [
      weighIn(date, index % 2 === 0 ? base : base + (inAfter ? 0.6 : -0.1)),
    ];
  });
  return bodyData({
    weights,
    days: days.map((date) => daySummary(date, drinking.has(date) ? 2 : 0)),
  });
}

describe("the Patterns tab", () => {
  it("compares the morning after a drinking day with the other mornings, from pairs of weigh-ins on two days in a row", () => {
    const pairs = morningPairsOf(pairedData(5, 5));

    expect(pairs.afterDrinks.count).toBe(5);
    expect(pairs.afterDrinks.mean).toBeCloseTo(0.6);
    expect(pairs.others.count).toBeGreaterThanOrEqual(5);
    expect(pairs.enough).toBe(true);
    expect(morningFigureOf(pairs, wording)).toMatchObject({
      value: "+0.6",
      enough: true,
    });
  });

  it("needs 5 mornings in each group", () => {
    const pairs = morningPairsOf(pairedData(4, 8));

    expect(pairs.afterDrinks.count).toBe(4);
    expect(pairs.enough).toBe(false);
    expect(morningFigureOf(pairs, wording)).toEqual({
      value: "–",
      line: "Not enough mornings yet",
      enough: false,
    });
    expect(
      bodyTabSummaryOf("patterns", pairedData(4, 8), wording),
    ).toMatchObject({ value: "–", unit: "after drinks" });
  });

  it("leaves out a pair whose first day is not logged, and estimated weights", () => {
    const base = pairedData(5, 5);
    const unlogged = bodyData({
      ...base,
      days: base.days.map((day) =>
        day.date === "2026-11-01" ? daySummary(day.date, 0, false) : day,
      ),
    });
    expect(morningPairsOf(unlogged).afterDrinks.count).toBe(4);
    const estimated = bodyData({
      ...base,
      weights: base.weights.map((weight) =>
        weight.date === "2026-11-02" ? { ...weight, estimated: true } : weight,
      ),
    });
    expect(morningPairsOf(estimated).afterDrinks.count).toBe(4);
  });

  it("averages each weekday against the trend over 12 weeks and leaves a weekday never weighed empty", () => {
    const noSundays = bodyData({
      weights: DATA.weights.filter((weight) => isoWeekdayOf(weight.date) !== 7),
    });
    const differences = weekdayDifferencesOf(noSundays);
    const bars = weekdayBarsOf(differences, wording);

    expect(differences).toHaveLength(7);
    expect(differences[6]).toEqual({ weekday: 7, mean: null, count: 0 });
    expect(differences[0]?.count).toBeGreaterThan(5);
    expect(bars[6]).toMatchObject({
      value: null,
      valueText: "No weigh-in on this day",
    });
    expect(bars[0]?.label).toBe("Mon");
    expect(bars.map((bar) => bar.role)).toEqual(
      differences.map(({ mean }) => weekdayBarRoleOf(mean)),
    );
    const extremes = weekdayExtremesOf(differences);
    expect(extremes?.lightest.weekday).not.toBe(7);
    expect(extremes?.heaviest.weekday).not.toBe(7);
    expect(weekdayExtremesOf(weekdayDifferencesOf(NO_WEIGHT))).toBeNull();
  });

  it("names the lightest and the heaviest weekday and the longest run of weigh-ins", () => {
    const figures = patternFiguresOf(DATA, weekdayDifferencesOf(DATA), wording);

    expect(figures[0]?.label).toBe("Lightest day");
    expect(figures[0]?.value).toMatch(/day$/);
    expect(figures[1]?.note).toMatch(/between them$/);
    expect(figures[2]).toMatchObject({
      label: "Longest run, 12 months",
      value: "8",
      unit: "days",
    });
    expect(longestRunOf(weighInsOf(DATA.weights), BODY_TODAY)).toEqual({
      days: 8,
      last: "2026-12-12",
    });
    expect(patternFiguresOf(NO_WEIGHT, [], wording)[2]).toMatchObject({
      value: "–",
      note: "No weigh-in in 12 months",
    });
  });

  it("draws every weigh-in, darker the morning after a drinking day", () => {
    const matrix = weighInMatrixOf(DATA, wording);
    const today = matrix.days.at(-1);
    const afterDrinks = matrix.days.filter(
      (day) => day.mark === "weigh-in-after-drinks",
    );

    expect(today?.key).toBe(BODY_TODAY);
    expect(today?.valueText).toBe("91.4 kg");
    expect(afterDrinks.length).toBeGreaterThan(0);
    for (const day of afterDrinks) {
      expect(day.detail).toBe("After a drinking day");
    }
    expect(matrix.days.some((day) => day.mark === "zero")).toBe(true);
    expect(
      weighInMatrixOf(NO_WEIGHT, wording).days.every(
        (day) => day.mark === "missing",
      ),
    ).toBe(true);
  });

  it("counts the days weighed this month and the pairs used", () => {
    expect(monthWeighInsOf(DATA)).toEqual({ weighed: 14, days: 16 });
    const counts = patternCountsOf(DATA, morningPairsOf(DATA), wording);
    expect(counts[0]).toMatchObject({ value: "14", note: "of 16 days" });
    expect(counts[1]?.note).toMatch(/after drinks · \d+ other mornings$/);
  });
});

describe("the small charts of the tabs", () => {
  it("gives Weight the latest weight and the recent trend from a floor, every bar in the accent", () => {
    const summary = bodyTabSummaryOf("weight", DATA, wording);

    expect(summary).toMatchObject({
      value: "91.4",
      unit: "kg",
      centered: false,
    });
    expect(summary.bars).toHaveLength(60);
    expect(summary.bars.every((bar) => bar.role === "accent")).toBe(true);
    expect(summary.floor).toBeLessThan(91.6);
  });

  it("gives Plan what is left with the headline, and the 14 weeks of its chart around zero, each in the role of its bar there", () => {
    const summary = bodyTabSummaryOf("plan", DATA, wording);
    const weekly = weeklyBarsOf(DATA, wording).bars;

    expect(summary).toMatchObject({
      value: "6.4",
      unit: "On track",
      centered: true,
    });
    expect(summary.bars).toHaveLength(14);
    expect(summary.bars.map((bar) => bar.key)).toEqual(
      weekly.map((bar) => bar.key),
    );
    expect(summary.bars.map((bar) => bar.value)).toEqual(
      weekly.map((bar) => bar.value ?? 0),
    );
    expect(summary.bars.map((bar) => bar.role)).toEqual(
      weekly.map((bar) => bar.role),
    );
    expect(summary.bars.some((bar) => bar.role === "accent")).toBe(true);
    expect(summary.bars.some((bar) => bar.role === "neutral")).toBe(true);
    expect(bodyTabSummaryOf("plan", NO_PLAN, wording).unit).toBe(
      "No weight plan",
    );
  });

  it("gives Patterns the morning after drinks and the seven weekdays of its chart, each in the role of its bar there", () => {
    const paired = pairedData(6, 6);
    const summary = bodyTabSummaryOf("patterns", paired, wording);
    const weekdays = weekdayBarsOf(weekdayDifferencesOf(paired), wording);

    expect(summary.value).toBe("+0.6");
    expect(summary.unit).toBe("kg after drinks");
    expect(summary.bars).toHaveLength(7);
    expect(summary.bars.map((bar) => bar.role)).toEqual(
      weekdays.map((bar) => bar.role),
    );
    expect(summary.bars.map((bar) => bar.value)).toEqual(
      weekdays.map((bar) => bar.value ?? 0),
    );
  });

  it("lights a weekday lighter than the trend by a tenth or more, and leaves zero, a gain and a missing weekday grey", () => {
    expect(weekdayBarRoleOf(-0.3)).toBe("accent");
    expect(weekdayBarRoleOf(-0.06)).toBe("accent");
    expect(weekdayBarRoleOf(-0.04)).toBe("neutral");
    expect(weekdayBarRoleOf(0)).toBe("neutral");
    expect(weekdayBarRoleOf(0.2)).toBe("neutral");
    expect(weekdayBarRoleOf(null)).toBe("neutral");
  });

  it("shows dashes without a weight", () => {
    for (const tab of BODY_TABS) {
      expect(bodyTabSummaryOf(tab, NO_WEIGHT, wording).value).toBe("–");
    }
  });
});

describe("Body in French", () => {
  it("writes its figures and words in French", () => {
    const french = wordingOf("fr");

    expect(weightStripOf(DATA, french)[0]?.value).toBe("91,4");
    expect(weightStripOf(DATA, french)[3]?.value).toBe("Dans les temps");
    expect(weightChartOf(DATA, "30D", french).title).toBe(
      "Les 30 derniers jours",
    );
    expect(paceOf(DATA, french).line).toMatch(/^Plus rapide que nécessaire/);
  });
});
