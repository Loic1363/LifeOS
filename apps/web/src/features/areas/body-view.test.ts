import type { LoggedWeight } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  NO_TREND,
  planStatus,
  planTrend,
  weightPlan,
  PLAN,
} from "../../../test/weight-plan-fixtures";
import {
  bodyChart,
  bodyHeader,
  bodyStatus,
  periodRange,
  PLAN_HEADLINE_TEXT,
  type BodySources,
} from "./body-view";

const TODAY = "2026-11-11";

const WEIGHTS: readonly LoggedWeight[] = [
  { date: "2026-05-20", weightKg: 102.4, estimated: false },
  { date: "2026-08-01", weightKg: 98.1, estimated: false },
  { date: "2026-11-04", weightKg: 94.6, estimated: false },
  { date: "2026-11-11", weightKg: 94.2, estimated: false },
];

function sources(overrides: Partial<BodySources> = {}): BodySources {
  return {
    weights: WEIGHTS,
    plan: weightPlan(),
    today: TODAY,
    period: "90D",
    ...overrides,
  };
}

describe("the period of the weight chart", () => {
  it("ends 30D and 90D at today, today included", () => {
    expect(periodRange(sources({ period: "30D" }))).toEqual({
      from: "2026-10-13",
      to: TODAY,
    });
    expect(periodRange(sources({ period: "90D" }))).toEqual({
      from: "2026-08-14",
      to: TODAY,
    });
  });

  it("ends 1Y at today without a projection", () => {
    expect(
      periodRange(
        sources({ period: "1Y", plan: weightPlan({ trend: NO_TREND }) }),
      ),
    ).toEqual({ from: "2025-11-12", to: TODAY });
  });

  it("extends 1Y to the projected date when it comes within 13 weeks", () => {
    expect(
      periodRange(
        sources({
          period: "1Y",
          plan: weightPlan({
            trend: planTrend({ projectedDate: "2026-12-20" }),
          }),
        }),
      ),
    ).toEqual({ from: "2025-11-12", to: "2026-12-20" });
  });

  it("extends 1Y by 13 weeks at most", () => {
    expect(periodRange(sources({ period: "1Y" })).to).toBe("2027-02-10");
    expect(
      periodRange(
        sources({
          period: "1Y",
          plan: weightPlan({
            trend: planTrend({ projectedDate: null, position: "behind" }),
          }),
        }),
      ).to,
    ).toBe("2027-02-10");
  });

  it("ends All at the last projection point when it comes after the target date", () => {
    const late = planTrend({
      projectedDate: "2027-09-01",
      points: [
        { date: "2026-10-15", weightKg: 96 },
        { date: "2027-09-01", weightKg: 80 },
      ],
    });
    expect(
      periodRange(sources({ period: "All", plan: weightPlan({ trend: late }) }))
        .to,
    ).toBe("2027-09-01");
  });

  it("shows the whole plan up to the target date with All", () => {
    expect(periodRange(sources({ period: "All" }))).toEqual({
      from: "2026-05-20",
      to: PLAN.targetDate,
    });
  });

  it("starts All at the plan start when it comes before the first weight", () => {
    expect(
      periodRange(sources({ period: "All", weights: WEIGHTS.slice(1) })).from,
    ).toBe("2026-05-20");
    expect(
      periodRange(
        sources({
          period: "All",
          weights: WEIGHTS.slice(1),
          plan: weightPlan({
            journey: { ...weightPlan().journey, startDate: "2026-08-01" },
          }),
        }),
      ).from,
    ).toBe(PLAN.startDate);
  });

  it("ends All at today without a plan", () => {
    expect(
      periodRange(
        sources({
          period: "All",
          plan: weightPlan({
            plan: null,
            points: [],
            status: null,
            trend: NO_TREND,
          }),
        }),
      ),
    ).toEqual({ from: "2026-05-20", to: TODAY });
  });
});

describe("the weight chart", () => {
  it("draws the weights and the corridor, without a middle line", () => {
    const chart = bodyChart(sources());
    expect(chart.series.map((line) => line.id)).toEqual(["weight"]);
    expect(chart.series[0]?.points).toHaveLength(WEIGHTS.length);
    expect(chart.band?.points).toHaveLength(weightPlan().points.length);
    for (const point of chart.band?.points ?? []) {
      expect(point.low).toBeLessThanOrEqual(point.high);
    }
  });

  it("draws the projection as one dashed line in 1Y and All only", () => {
    expect(
      bodyChart(sources({ period: "1Y" })).series.map((line) => line.id),
    ).toEqual(["weight", "projection"]);
    const all = bodyChart(sources({ period: "All" }));
    expect(all.series[1]).toMatchObject({ tone: "projection" });
    expect(all.series[1]?.points.map((point) => point.value)).toEqual([
      96.5, 94.2, 80,
    ]);
    expect(
      bodyChart(sources({ period: "90D" })).series.map((line) => line.id),
    ).toEqual(["weight"]);
  });

  it("draws no projection without a trend", () => {
    expect(
      bodyChart(
        sources({ period: "All", plan: weightPlan({ trend: NO_TREND }) }),
      ).series.map((line) => line.id),
    ).toEqual(["weight"]);
  });

  it("moves day by day on 30D and 90D, and point by point on 1Y and All", () => {
    expect(bodyChart(sources({ period: "30D" })).cursor).toBe("days");
    expect(bodyChart(sources({ period: "90D" })).cursor).toBe("days");
    expect(bodyChart(sources({ period: "1Y" })).cursor).toBe("points");
    expect(bodyChart(sources({ period: "All" })).cursor).toBe("points");
  });

  it("draws no corridor without a plan", () => {
    const chart = bodyChart(
      sources({ plan: weightPlan({ plan: null, points: [], status: null }) }),
    );
    expect(chart.band).toBeUndefined();
  });

  it("widens the scale to the target with 1Y and All only", () => {
    expect(bodyChart(sources({ period: "30D" })).reference).toEqual({
      value: 80,
      label: "Target 80 kg",
      widensScale: false,
    });
    expect(bodyChart(sources({ period: "90D" })).reference?.widensScale).toBe(
      false,
    );
    expect(bodyChart(sources({ period: "1Y" })).reference?.widensScale).toBe(
      true,
    );
    expect(bodyChart(sources({ period: "All" })).reference?.widensScale).toBe(
      true,
    );
  });

  it("draws no target line without a target weight", () => {
    const plan = weightPlan({ plan: null, points: [], status: null });
    const chart = bodyChart(
      sources({
        plan: { ...plan, journey: { ...plan.journey, targetWeightKg: null } },
      }),
    );
    expect(chart.reference).toBeUndefined();
  });

  it("marks the start of the journey", () => {
    const [start] = bodyChart(sources()).annotations;
    expect(start?.label).toBe("Start 102.4 kg");
    expect(start?.value).toBe(102.4);
    expect(start?.date).toEqual(new Date(2026, 4, 20));
  });

  it("sets the time domain to the period", () => {
    expect(bodyChart(sources({ period: "30D" })).domain).toEqual({
      from: new Date(2026, 9, 13),
      to: new Date(2026, 10, 11),
    });
  });

  it("summarizes the period, the latest weight and the corridor", () => {
    expect(bodyChart(sources({ period: "30D" })).summary).toBe(
      "2 weights between Tue 13 Oct 2026 and Wed 11 Nov 2026, the latest 94.2 kg on Wed 11 Nov 2026. The corridor runs from 101 kg on Mon 1 Jun 2026 to 80 kg on Tue 1 Jun 2027.",
    );
    expect(
      bodyChart(
        sources({
          weights: [],
          plan: weightPlan({ plan: null, points: [], status: null }),
          period: "30D",
        }),
      ).summary,
    ).toBe(
      "No weight between Tue 13 Oct 2026 and Wed 11 Nov 2026. The target is 80 kg.",
    );
  });

  it("adds the projection to the summary when it is drawn", () => {
    expect(bodyChart(sources({ period: "All" })).summary).toMatch(
      / At the current pace of −0\.85 kg\/week, the projection reaches the target in Apr 2027\.$/,
    );
  });
});

describe("the Body header", () => {
  it("shows nothing without a weight", () => {
    expect(bodyHeader([], weightPlan())).toBeNull();
  });

  it("shows a single weight with its day", () => {
    expect(bodyHeader(WEIGHTS.slice(0, 1), weightPlan())).toEqual({
      weight: "102.4 kg",
      comparison: "on Wed 20 May",
    });
  });

  it("shows the change since the previous weight, good when it goes towards the target", () => {
    expect(bodyHeader(WEIGHTS, weightPlan())).toEqual({
      weight: "94.2 kg",
      delta: { direction: "positive", trend: "down", label: "−0.4 kg" },
      comparison: "since Wed 4 Nov",
    });
    expect(
      bodyHeader(
        [
          { date: "2026-11-04", weightKg: 94.2, estimated: false },
          { date: "2026-11-11", weightKg: 94.6, estimated: false },
        ],
        weightPlan(),
      )?.delta,
    ).toEqual({ direction: "negative", trend: "up", label: "+0.4 kg" });
  });

  it("keeps the change neutral without a target", () => {
    const plan = weightPlan({ plan: null, points: [], status: null });
    expect(
      bodyHeader(WEIGHTS, {
        ...plan,
        journey: { ...plan.journey, targetWeightKg: null },
      })?.delta?.direction,
    ).toBe("neutral");
  });
});

describe("the plan status", () => {
  it("waits for the plan", () => {
    expect(bodyStatus(undefined)).toEqual({
      headline: "–",
      headlineTone: "neutral",
      rows: [],
      needsGoals: false,
    });
  });

  it("asks for a weight plan when it is incomplete", () => {
    expect(
      bodyStatus(weightPlan({ plan: null, points: [], status: null })),
    ).toEqual({
      headline: "No weight plan",
      headlineTone: "neutral",
      rows: [{ label: "Current pace", value: "−0.85 kg/week" }],
      needsGoals: true,
    });
  });

  it("gives the position, the paces, the arrival, what remains and the corridor of today", () => {
    expect(bodyStatus(weightPlan())).toEqual({
      headline: "On track",
      headlineTone: "positive",
      rows: [
        { label: "Current pace", value: "−0.85 kg/week" },
        { label: "Needed pace", value: "−0.47 kg/week" },
        { label: "Projected arrival", value: "Apr 2027 · 5 weeks early" },
        { label: "Remaining", value: "14.2 kg" },
        { label: "Corridor today", value: "91.8–96.6 kg" },
      ],
      needsGoals: false,
    });
  });

  it("shows the headline the API gives, whatever the corridor and the trend say", () => {
    const status = bodyStatus(
      weightPlan({
        headline: { code: "behind_plan", tone: "negative" },
        status: planStatus({ position: "inside" }),
        trend: planTrend({ position: "ahead" }),
      }),
    );
    expect(status.headline).toBe("Behind plan");
    expect(status.headlineTone).toBe("negative");
  });

  it("asks for goals when the API gives no headline", () => {
    const status = bodyStatus(weightPlan({ headline: null }));
    expect(status.headline).toBe("No weight plan");
    expect(status.needsGoals).toBe(true);
  });

  it("leaves the corridor of today out before the plan has started", () => {
    expect(
      bodyStatus(weightPlan({ corridorToday: null })).rows.map(
        (row) => row.label,
      ),
    ).toEqual([
      "Current pace",
      "Needed pace",
      "Projected arrival",
      "Remaining",
    ]);
  });

  it("says when there is not enough data for a pace or an arrival", () => {
    const { rows } = bodyStatus(
      weightPlan({ trend: { ...NO_TREND, position: "no_trend" } }),
    );
    expect(rows[0]).toEqual({
      label: "Current pace",
      value: "Not enough weights",
    });
    expect(rows[2]).toEqual({ label: "Projected arrival", value: "–" });
  });

  it("says when the current pace never reaches the target", () => {
    expect(
      bodyStatus(
        weightPlan({
          trend: planTrend({
            position: "behind",
            kgPerWeek: 0.2,
            projectedDate: null,
            daysFromTargetDate: null,
          }),
        }),
      ).rows[2],
    ).toEqual({ label: "Projected arrival", value: "Not at this pace" });
  });

  it("names an arrival on the target date", () => {
    expect(
      bodyStatus(
        weightPlan({
          trend: planTrend({
            position: "on_track",
            projectedDate: "2027-06-01",
            daysFromTargetDate: 0,
          }),
        }),
      ).rows[2]?.value,
    ).toBe("Jun 2027 · on the target date");
  });

  it("says when the target date has passed", () => {
    expect(
      bodyStatus(
        weightPlan({ status: planStatus({ requiredKgPerWeek: null }) }),
      ).rows[1],
    ).toEqual({ label: "Needed pace", value: "Target date passed" });
  });
});

describe("the status headline", () => {
  it.each([
    ["on_track", "On track", "positive"],
    ["faster_than_planned", "Faster than planned", "neutral"],
    ["catching_up", "Catching up", "neutral"],
    ["slowing_down", "Slowing down", "neutral"],
    ["behind_plan", "Behind plan", "negative"],
    ["not_enough_data", "Not enough data", "neutral"],
  ] as const)(
    "writes the headline %s as %s with the tone %s",
    (code, text, tone) => {
      const status = bodyStatus(weightPlan({ headline: { code, tone } }));

      expect(status.headline).toBe(text);
      expect(status.headlineTone).toBe(tone);
      expect(PLAN_HEADLINE_TEXT[code]).toBe(text);
    },
  );
});
