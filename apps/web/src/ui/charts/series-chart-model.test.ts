import { describe, expect, it } from "vitest";
import {
  seriesChartModel,
  type ChartedSeries,
  type SeriesChartInput,
  type SeriesChartModel,
} from "./series-chart-model";

const WIDE = 800;
const PHONE = 358;

function daysOf(count: number): readonly Date[] {
  return Array.from({ length: count }, (_, day) => new Date(2026, 0, day + 1));
}

function series(
  key: string,
  values: readonly (number | null)[],
  changes: Partial<ChartedSeries> = {},
): ChartedSeries {
  return {
    key,
    label: key,
    area: "sleep",
    pattern: "solid",
    strength: "first",
    values,
    averages: null,
    tickUnit: 1,
    highestPossible: null,
    formatValue: String,
    formatTick: String,
    ...changes,
  };
}

function modelOf(
  input: Partial<SeriesChartInput> & Pick<SeriesChartInput, "series">,
): SeriesChartModel {
  const model = seriesChartModel({
    kind: "bars",
    days: daysOf(input.series[0]?.values.length ?? 0),
    sharesScale: true,
    width: WIDE,
    ...input,
  });
  if (model === null) {
    throw new Error("The chart has nothing to draw");
  }
  return model;
}

const constant = (days: number, value = 4) =>
  Array.from({ length: days }, () => value);

describe("lines", () => {
  it("share one labelled axis when their units match", () => {
    const { lines, valueTicks } = modelOf({
      kind: "lines",
      series: [series("a", [100, 102, 104]), series("b", [100, 104, 100])],
    });

    expect(valueTicks.length).toBeGreaterThan(1);
    expect(valueTicks[0]?.value).toBeGreaterThan(90);
    expect(lines[0]?.heights[0]).toBe(lines[1]?.heights[0]);
    expect(lines[0]?.heights[2]).toBe(lines[1]?.heights[1]);
  });

  it("run on their own scales, without a value axis, when units differ", () => {
    const { box, lines, valueTicks, guides } = modelOf({
      kind: "lines",
      sharesScale: false,
      series: [series("a", [100, 104]), series("b", [1, 2])],
    });

    expect(valueTicks).toEqual([]);
    expect(guides).toHaveLength(3);
    expect(lines.map(({ heights }) => heights)).toEqual([
      [box.bottom, box.top],
      [box.bottom, box.top],
    ]);
  });

  it("break at a missing day", () => {
    const [line] = modelOf({
      kind: "lines",
      series: [series("a", [1, 2, null, 4, 5])],
    }).lines;

    expect(line?.paths).toHaveLength(2);
  });
});

describe("area", () => {
  it("fills from zero, one shape per run of days", () => {
    const { fills, valueTicks, box } = modelOf({
      kind: "area",
      series: [series("a", [50, 60, null, 55, 58])],
    });

    expect(valueTicks[0]).toMatchObject({ value: 0, y: box.bottom });
    expect(fills[0]?.path.match(/M/g)).toHaveLength(2);
  });
});

describe("bars", () => {
  it("stand side by side on one axis from zero, with none for a missing day", () => {
    const { bars, box, valueTicks, step } = modelOf({
      series: [series("a", [4, null, 8]), series("b", [8, 4, 0])],
    });
    const [firstA, firstB] = bars;

    expect(step).toBe("day");
    expect(valueTicks[0]?.value).toBe(0);
    expect(bars.map((bar) => bar.series)).toEqual(["a", "b", "b", "a", "b"]);
    expect((firstA?.x ?? 0) + (firstA?.width ?? 0)).toBeCloseTo(firstB?.x ?? 0);
    expect((firstB?.height ?? 0) / (firstA?.height ?? 1)).toBeCloseTo(2);
    expect((firstA?.y ?? 0) + (firstA?.height ?? 0)).toBeCloseTo(box.bottom);
  });

  it("keep a sliver for a real zero", () => {
    const zero = modelOf({ series: [series("a", [0, 5])] }).bars[0];

    expect(zero?.height).toBe(1);
  });

  it.each([
    [30, WIDE, "day"],
    [90, WIDE, "day"],
    [365, WIDE, "week"],
    [90, PHONE, "week"],
    [1000, PHONE, "month"],
  ])("over %i days in %i px, give one bar per %s", (days, width, step) => {
    const model = modelOf({ width, series: [series("a", constant(days))] });

    expect(model.step).toBe(step);
    expect(model.positions).toHaveLength(model.slots.length);
  });

  it.each([1, 2, 3, 4])(
    "are never thinner than 3 px with %i series over a year",
    (count) => {
      const { bars } = modelOf({
        series: Array.from({ length: count }, (_, index) =>
          series(String(index), constant(365)),
        ),
      });

      expect(
        Math.min(...bars.map(({ width }) => width)),
      ).toBeGreaterThanOrEqual(3);
    },
  );

  it("show the daily average, not the sum, per week", () => {
    const { slotValues, totals } = modelOf({
      series: [series("a", constant(365, 4))],
    });

    expect(new Set(slotValues[0])).toEqual(new Set([4]));
    expect(totals).toBeNull();
  });
});

describe("stacked bars", () => {
  const DEEP = series("deep", [2, 2, 2]);
  const AWAKE = series("awake", [1, null, 2], { strength: "second" });

  it("pile the parts up and give the total", () => {
    const { bars, totals } = modelOf({
      kind: "stackedBars",
      series: [DEEP, AWAKE],
    });
    const [deep, awake] = bars;

    expect(totals).toEqual([3, null, 4]);
    expect(deep?.x).toBe(awake?.x);
    expect((awake?.y ?? 0) + (awake?.height ?? 0)).toBeCloseTo(
      (deep?.y ?? 0) - 1,
    );
  });

  it("leave out a night without every part, and still read the parts known", () => {
    const { bars, slotValues } = modelOf({
      kind: "stackedBars",
      series: [DEEP, AWAKE],
    });

    expect(bars).toHaveLength(4);
    expect(slotValues.map((values) => values[1])).toEqual([2, null]);
  });

  it("average only the complete nights of a week", () => {
    const days = 365;
    const missing = constant(days).map((value, day) =>
      day % 7 === 0 ? null : value,
    );
    const { step, totals } = modelOf({
      kind: "stackedBars",
      series: [
        series(
          "a",
          constant(days).map((value, day) => (day % 7 === 0 ? 99 : value)),
        ),
        series("b", missing),
      ],
    });

    expect(step).toBe("week");
    expect(new Set(totals?.slice(1, -1))).toEqual(new Set([8]));
  });

  it("have nothing to draw when no night is complete", () => {
    expect(
      seriesChartModel({
        kind: "stackedBars",
        series: [series("a", [1, null]), series("b", [null, 1])],
        days: daysOf(2),
        sharesScale: true,
        width: WIDE,
      }),
    ).toBeNull();
  });
});

describe("the value axis", () => {
  it("never climbs above the highest possible value", () => {
    const topOf = (highestPossible: number | null) =>
      modelOf({
        series: [series("mood", [4, 5, 3], { highestPossible })],
      }).valueTicks.at(-1);

    expect(topOf(5)?.value).toBe(5);
    expect(topOf(null)?.value).toBeGreaterThan(5);
  });

  it("ticks in the unit shown and never repeats a label", () => {
    const { valueTicks } = modelOf({
      series: [
        series("a", [3600 * 7, 3600 * 8], {
          tickUnit: 3600,
          formatTick: (value) => `${String(value / 3600)} h`,
        }),
      ],
    });
    const labels = valueTicks.map(({ label }) => label);

    expect(labels).toContain("8 h");
    expect(
      modelOf({
        kind: "lines",
        series: [series("a", [100, 100.1], { formatTick: () => "100" })],
      }).valueTicks,
    ).toHaveLength(1);
  });
});
