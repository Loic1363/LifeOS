import { describe, expect, it } from "vitest";
import { defaultScale } from "../../style";
import { barChartModel, type ChartBar } from "./bar-chart-model";
import {
  nearestIndex,
  plotBoxOf,
  timeScaleOf,
  timeTicksOf,
  valueScaleOf,
  valueTicksOf,
  type TimePoint,
} from "./chart-geometry";
import { lineChartModel, type LineSeries } from "./line-chart-model";
import { trendBoxOf, trendChartModel } from "./trend-chart-model";

const { chartMetricsPx } = defaultScale;

const WIDTH = 640;

function day(dayOfMonth: number, month = 10): Date {
  return new Date(2026, month, dayOfMonth);
}

function weights(...values: readonly number[]): TimePoint[] {
  return values.map((value, index) => ({ date: day(1 + index), value }));
}

function weightSeries(...values: readonly number[]): LineSeries {
  return { id: "weight", label: "Weight", points: weights(...values) };
}

function bars(...values: readonly number[]): ChartBar[] {
  return values.map((value, index) => ({
    key: `W${String(40 + index)}`,
    label: `W${String(40 + index)}`,
    title: `Week ${String(40 + index)}`,
    value,
    valueText: `${String(value)} units`,
  }));
}

describe("plotBoxOf", () => {
  it("keeps room for the value axis on the left and the time axis below", () => {
    const box = plotBoxOf(WIDTH, "lg");
    expect(box.left).toBe(chartMetricsPx.axisWidth);
    expect(box.right).toBe(WIDTH - chartMetricsPx.inset);
    expect(box.bottom).toBe(
      chartMetricsPx.heightLg - chartMetricsPx.axisHeight,
    );
    expect(box.outerHeight).toBe(chartMetricsPx.heightLg);
  });

  it("never has a negative width", () => {
    expect(plotBoxOf(10, "sm").width).toBeGreaterThan(0);
  });
});

describe("valueScaleOf", () => {
  const box = plotBoxOf(WIDTH, "md");

  it("covers the values with rounded bounds, the highest at the top", () => {
    const scale = valueScaleOf([97.2, 101], box);
    const [lowest = 0, highest = 0] = scale.domain();
    expect(lowest).toBeLessThanOrEqual(97.2);
    expect(highest).toBeGreaterThanOrEqual(101);
    expect(scale(highest)).toBe(box.top);
    expect(scale(lowest)).toBe(box.bottom);
  });

  it("starts at zero for bars, even when every value is zero", () => {
    expect(valueScaleOf([4, 9], box, true).domain()[0]).toBe(0);
    const flat = valueScaleOf([0, 0], box, true);
    expect(flat.domain()[0]).toBe(0);
    expect(flat.domain()[1]).toBeGreaterThan(0);
  });

  it("gives a single value some room", () => {
    const [lowest = 0, highest = 0] = valueScaleOf([80], box).domain();
    expect(lowest).toBeLessThan(80);
    expect(highest).toBeGreaterThan(80);
  });

  it("places its ticks inside the plot", () => {
    const scale = valueScaleOf([80, 112], box);
    const ticks = valueTicksOf(scale, box);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    for (const tick of ticks) {
      expect(tick.y).toBeGreaterThanOrEqual(box.top);
      expect(tick.y).toBeLessThanOrEqual(box.bottom);
    }
  });
});

describe("timeTicksOf", () => {
  const box = plotBoxOf(WIDTH, "lg");

  it("labels a short period with days", () => {
    const scale = timeScaleOf({ from: day(1), to: day(30) }, box);
    const labels = timeTicksOf(scale, box).map((tick) => tick.label);
    expect(labels.length).toBeGreaterThanOrEqual(2);
    expect(labels.every((label) => /^\d{1,2} Nov$/.test(label))).toBe(true);
  });

  it("labels a long period with months, the year on the first and on January", () => {
    const scale = timeScaleOf(
      { from: new Date(2026, 5, 1), to: new Date(2027, 5, 1) },
      box,
    );
    const labels = timeTicksOf(scale, box).map((tick) => tick.label);
    expect(labels[0]).toMatch(/^[A-Z][a-z]{2} 2026$/);
    expect(labels).toContain("Jan 2027");
    expect(labels.some((label) => /^[A-Z][a-z]{2}$/.test(label))).toBe(true);
  });
});

describe("timeTicksOf on a narrow plot", () => {
  it("labels a year with at least two ticks", () => {
    const narrow = plotBoxOf(330, "lg");
    const scale = timeScaleOf(
      { from: new Date(2025, 10, 14), to: new Date(2026, 10, 13) },
      narrow,
    );
    expect(timeTicksOf(scale, narrow).length).toBeGreaterThanOrEqual(2);
  });
});

describe("nearestIndex", () => {
  it("finds the closest position", () => {
    expect(nearestIndex([10, 20, 40], 0)).toBe(0);
    expect(nearestIndex([10, 20, 40], 26)).toBe(1);
    expect(nearestIndex([10, 20, 40], 400)).toBe(2);
  });
});

describe("lineChartModel", () => {
  it("is empty with fewer than two points", () => {
    expect(lineChartModel({ series: [], width: WIDTH, size: "lg" })).toBeNull();
    expect(
      lineChartModel({
        series: [weightSeries(101)],
        width: WIDTH,
        size: "lg",
      }),
    ).toBeNull();
  });

  it("is empty when fewer than two points fall inside the period", () => {
    expect(
      lineChartModel({
        series: [weightSeries(101, 100.6, 100.2)],
        domain: { from: day(3), to: day(30) },
        width: WIDTH,
        size: "lg",
      }),
    ).toBeNull();
  });

  it("plots the points of the first series from left to right inside the plot", () => {
    const model = lineChartModel({
      series: [weightSeries(101, 100.6, 100.9, 100.2)],
      width: WIDTH,
      size: "lg",
    });
    expect(model?.points).toHaveLength(4);
    const xs = model?.points.map((point) => point.x) ?? [];
    expect(xs).toEqual([...xs].sort((left, right) => left - right));
    expect(xs[0]).toBe(model?.box.left);
    expect(xs.at(-1)).toBe(model?.box.right);
    for (const point of model?.points ?? []) {
      expect(point.y).toBeGreaterThanOrEqual(model?.box.top ?? 0);
      expect(point.y).toBeLessThanOrEqual(model?.box.bottom ?? 0);
    }
    expect(model?.lines[0]?.path.startsWith("M")).toBe(true);
  });

  it("keeps only the points of the period", () => {
    const model = lineChartModel({
      series: [weightSeries(101, 100.6, 100.9, 100.2)],
      domain: { from: day(2), to: day(4) },
      width: WIDTH,
      size: "lg",
    });
    expect(model?.points.map((point) => point.value)).toEqual([
      100.6, 100.9, 100.2,
    ]);
  });

  it("draws a band from two points on", () => {
    const series = [weightSeries(101, 100.6)];
    const band = {
      label: "Corridor",
      points: [
        { date: day(1), low: 100, high: 102 },
        { date: day(2), low: 99.5, high: 101.8 },
      ],
    };
    expect(
      lineChartModel({ series, band, width: WIDTH, size: "lg" })?.bandPath,
    ).toMatch(/^M.*Z$/);
    expect(
      lineChartModel({
        series,
        band: { label: "Corridor", points: band.points.slice(0, 1) },
        width: WIDTH,
        size: "lg",
      })?.bandPath,
    ).toBeNull();
  });

  it("leaves a reference line out of a scale it does not belong to", () => {
    const series = [weightSeries(101, 100.6)];
    const reference = { value: 80, label: "Target 80 kg" };
    expect(
      lineChartModel({ series, reference, width: WIDTH, size: "lg" })
        ?.referenceY,
    ).toBeNull();
  });

  it("widens the scale to a reference line that asks for it", () => {
    const model = lineChartModel({
      series: [weightSeries(101, 100.6)],
      reference: { value: 80, label: "Target 80 kg", widensScale: true },
      width: WIDTH,
      size: "lg",
    });
    expect(model?.referenceY).toBeGreaterThan(model?.points[0]?.y ?? Infinity);
    expect(model?.referenceY).toBeLessThanOrEqual(model?.box.bottom ?? 0);
  });

  it("places the annotations of the period, labelled away from the edge", () => {
    const model = lineChartModel({
      series: [weightSeries(101, 100.6, 100.9, 100.2)],
      annotations: [
        { date: day(1), value: 101, label: "Start 101 kg" },
        { date: day(4), value: 100.2, label: "Now" },
        { date: day(1, 9), value: 111.5, label: "Before" },
      ],
      domain: { from: day(1), to: day(4) },
      width: WIDTH,
      size: "lg",
    });
    expect(model?.annotations.map((annotation) => annotation.label)).toEqual([
      "Start 101 kg",
      "Now",
    ]);
    expect(model?.annotations.map((annotation) => annotation.align)).toEqual([
      "start",
      "end",
    ]);
  });
});

describe("barChartModel", () => {
  it("is empty with fewer than two bars", () => {
    expect(
      barChartModel({ bars: bars(4), width: WIDTH, size: "md" }),
    ).toBeNull();
  });

  it("stands every bar on the baseline and emphasizes the last one", () => {
    const model = barChartModel({
      bars: bars(4, 0, 9),
      width: WIDTH,
      size: "md",
    });
    expect(model?.bars.map((bar) => bar.emphasized)).toEqual([
      false,
      false,
      true,
    ]);
    for (const bar of model?.bars ?? []) {
      expect(bar.y + bar.height).toBe(model?.box.bottom);
    }
    expect(model?.bars[1]?.height).toBe(0);
    expect(model?.bars[2]?.height).toBeGreaterThan(
      model?.bars[0]?.height ?? Infinity,
    );
  });

  it("floats a range bar between its low and high values", () => {
    const model = barChartModel({
      bars: [
        ...bars(80),
        {
          key: "range",
          label: "range",
          title: "Range",
          value: 85,
          valueText: "20–85",
          low: 20,
        },
      ],
      width: WIDTH,
      size: "md",
    });
    const range = model?.bars[1];
    expect(range?.y).toBeLessThan(model?.box.bottom ?? 0);
    expect((range?.y ?? 0) + (range?.height ?? 0)).toBeLessThan(
      model?.box.bottom ?? 0,
    );
  });

  it("stacks the segments of a bar from the baseline, without emphasis", () => {
    const model = barChartModel({
      bars: [
        ...bars(6),
        {
          key: "stacked",
          label: "stacked",
          title: "Stacked",
          value: 8,
          valueText: "8",
          segments: [
            { key: "deep", value: 2, tone: "strongest" },
            { key: "light", value: 6, tone: "soft" },
          ],
        },
      ],
      width: WIDTH,
      size: "md",
    });
    const stacked = model?.bars[1];
    const [deep, light] = stacked?.plottedSegments ?? [];
    expect(stacked?.emphasized).toBe(false);
    expect((deep?.y ?? 0) + (deep?.height ?? 0)).toBeCloseTo(
      model?.box.bottom ?? 0,
    );
    expect((light?.y ?? 0) + (light?.height ?? 0)).toBeCloseTo(deep?.y ?? 0);
    expect(light?.y).toBeCloseTo(stacked?.y ?? 0);
    expect(light?.height).toBeCloseTo((deep?.height ?? 0) * 3);
  });

  it("never draws a bar wider than the widest allowed", () => {
    const model = barChartModel({
      bars: bars(4, 9),
      width: WIDTH,
      size: "md",
    });
    expect(model?.bars[0]?.width).toBe(chartMetricsPx.barMax);
  });

  it("keeps the limit inside the scale, above shorter bars", () => {
    const model = barChartModel({
      bars: bars(4, 9),
      limit: { value: 14, label: "Limit 14 units" },
      width: WIDTH,
      size: "md",
    });
    expect(model?.limitY).toBeGreaterThanOrEqual(model?.box.top ?? 0);
    expect(model?.limitY).toBeLessThan(model?.bars[1]?.y ?? 0);
  });

  it("writes the limit label just above the line while the bars under it stay below", () => {
    const model = barChartModel({
      bars: bars(20, 9, 4, 3),
      limit: { value: 14, label: "Limit 14 units" },
      width: WIDTH,
      size: "md",
    });

    expect(model?.bars[0]?.y).toBeLessThan(model?.limitY ?? 0);
    expect(model?.limitLabelY).toBe(
      (model?.limitY ?? 0) - chartMetricsPx.labelGap,
    );
  });

  it("lifts the limit label above a bar that passes the limit under it", () => {
    const model = barChartModel({
      bars: bars(4, 9, 3, 20),
      limit: { value: 14, label: "Limit 14 units" },
      width: WIDTH,
      size: "md",
    });
    const last = model?.bars.at(-1);

    expect(last?.y).toBeLessThan(model?.limitY ?? 0);
    expect(model?.limitLabelY).toBe((last?.y ?? 0) - chartMetricsPx.labelGap);
    expect(
      (model?.limitLabelY ?? 0) - chartMetricsPx.tickHeight,
    ).toBeGreaterThanOrEqual(model?.box.top ?? 0);
  });

  it("keeps the limit label inside the plot and above the bars when every bar passes the limit", () => {
    const model = barChartModel({
      bars: bars(20, 22, 21, 23, 19, 24),
      limit: { value: 14, label: "Limit 14 units" },
      width: WIDTH,
      size: "sm",
    });
    const labelLeft =
      (model?.box.right ?? 0) -
      "Limit 14 units".length * chartMetricsPx.tickCharacter;
    const under =
      model?.bars.filter((bar) => bar.x + bar.width > labelLeft) ?? [];

    expect(under.length).toBeGreaterThan(0);
    for (const bar of under) {
      expect(model?.limitLabelY).toBeLessThan(bar.y);
    }
    expect(
      (model?.limitLabelY ?? 0) - chartMetricsPx.tickHeight,
    ).toBeGreaterThanOrEqual(model?.box.top ?? 0);
    expect(model?.limitY).toBeGreaterThan(model?.limitLabelY ?? 0);
  });

  it("leaves the scale as it was when no bar under the label passes the limit", () => {
    const withLabel = barChartModel({
      bars: bars(20, 9, 4, 3),
      limit: { value: 14, label: "Limit 14 units" },
      width: WIDTH,
      size: "md",
    });
    const withoutLabel = barChartModel({
      bars: bars(20, 9, 4, 3),
      limit: { value: 14, label: "" },
      width: WIDTH,
      size: "md",
    });

    expect(withLabel?.valueTicks).toEqual(withoutLabel?.valueTicks);
    expect(withoutLabel?.limitLabelY).toBe(
      (withoutLabel?.limitY ?? 0) - chartMetricsPx.labelGap,
    );
  });

  it("labels fewer bars when they are many, always the last one", () => {
    const many = barChartModel({
      bars: bars(...Array.from({ length: 30 }, (_, index) => index)),
      width: WIDTH,
      size: "md",
    });
    const labelled = many?.bars.filter((bar) => bar.labelled) ?? [];
    expect(labelled.length).toBeLessThan(30);
    expect(many?.bars.at(-1)?.labelled).toBe(true);
    const few = barChartModel({
      bars: bars(1, 2, 3),
      width: WIDTH,
      size: "md",
    });
    expect(few?.bars.every((bar) => bar.labelled)).toBe(true);
  });
});

describe("trendChartModel", () => {
  it("keeps no room for a value axis, only for the time labels below", () => {
    const box = trendBoxOf(WIDTH);
    expect(box.left).toBe(chartMetricsPx.trendInset);
    expect(box.right).toBe(WIDTH - chartMetricsPx.trendInset);
    expect(box.outerHeight).toBe(chartMetricsPx.heightSm);
    expect(box.bottom).toBe(
      chartMetricsPx.heightSm - chartMetricsPx.axisHeight,
    );
    expect(trendBoxOf(10).width).toBeGreaterThan(0);
  });

  it("is empty with fewer than two points or with a single day", () => {
    expect(trendChartModel({ points: [], width: WIDTH })).toBeNull();
    expect(trendChartModel({ points: weights(101), width: WIDTH })).toBeNull();
    expect(
      trendChartModel({
        points: [
          { date: day(1), value: 101 },
          { date: day(1), value: 100 },
        ],
        width: WIDTH,
      }),
    ).toBeNull();
  });

  it("spans the plot from the first point to the latest, which it marks", () => {
    const model = trendChartModel({
      points: weights(101, 100.4, 100.8, 99.6),
      width: WIDTH,
    });
    expect(model?.path.startsWith(`M${String(model.box.left)},`)).toBe(true);
    expect(model?.latest.x).toBe(model?.box.right);
    expect(model?.latest.y).toBeGreaterThan(model?.box.top ?? Infinity);
    expect(model?.latest.y).toBeLessThanOrEqual(model?.box.bottom ?? 0);
  });

  it("marks the most recent point whatever the order of the points", () => {
    const points = weights(101, 100.4, 99.6);
    const forwards = trendChartModel({ points, width: WIDTH });
    const backwards = trendChartModel({
      points: [...points].reverse(),
      width: WIDTH,
    });
    expect(backwards).toEqual(forwards);
  });

  it("labels a long history with a few months", () => {
    const model = trendChartModel({
      points: [
        { date: day(1, 0), value: 111.5 },
        { date: day(1, 5), value: 106 },
        { date: day(13, 10), value: 101.7 },
      ],
      width: 420,
    });
    const labels = model?.timeTicks.map((tick) => tick.label) ?? [];
    expect(labels.length).toBeGreaterThanOrEqual(2);
    expect(labels.length).toBeLessThanOrEqual(5);
    expect(labels[0]).toMatch(/^[A-Z][a-z]{2} 2026$/);
  });
});
