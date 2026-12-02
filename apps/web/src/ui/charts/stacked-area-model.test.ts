import { describe, expect, it } from "vitest";
import { DEFAULT_CHART_STYLE } from "./chart-geometry";
import {
  roundStep,
  roundValueTicks,
  stackedAreaModel,
  stackedBoxOf,
  type StackedAreaLayer,
  type StackedAreaWeek,
} from "./stacked-area-model";

const LAYERS: readonly StackedAreaLayer[] = [
  { key: "health", label: "Health", area: "body" },
  { key: "social", label: "Social", area: "social" },
  { key: "learning", label: "Learning", area: "learning" },
];

function week(date: string, values: readonly number[]): StackedAreaWeek {
  return { date: new Date(`${date}T00:00:00`), label: date, values };
}

const WEEKS: readonly StackedAreaWeek[] = [
  week("2026-06-07", [80, 50, 10]),
  week("2026-07-05", [90, 60, 12]),
  week("2026-08-02", [100, 70, 20]),
  week("2026-11-29", [159, 140, 8]),
];

const WIDTH = 900;

describe("the round steps of the stacked chart", () => {
  it("draws at most three gridlines on round values", () => {
    expect(roundStep(307)).toBe(100);
    expect(roundValueTicks(307)).toEqual([100, 200, 300]);
    expect(roundValueTicks(830)).toEqual([250, 500, 750]);
    expect(roundValueTicks(40)).toEqual([20, 40]);
    expect(roundValueTicks(1000)).toEqual([500, 1000]);
    expect(roundValueTicks(0)).toEqual([]);
  });
});

describe("stackedAreaModel", () => {
  const model = stackedAreaModel({
    layers: LAYERS,
    weeks: WEEKS,
    width: WIDTH,
  });
  if (model === null) {
    throw new Error("the model should be drawn");
  }

  it("keeps the height of its token and leaves room above the plot for the total only", () => {
    const box = stackedBoxOf(WIDTH);
    const { metrics } = DEFAULT_CHART_STYLE;

    expect(box.outerHeight).toBe(metrics.stackedHeight);
    expect(box.left).toBe(metrics.axisWidth);
    expect(box.top).toBe(
      metrics.tickHeight + metrics.labelGap + metrics.endDotRadius,
    );
    expect(box.bottom).toBe(metrics.stackedHeight - metrics.axisHeight);
  });

  it("leaves no empty band above the highest total: it touches the top of the plot", () => {
    expect(Math.max(...model.totals)).toBe(model.end.total);
    expect(model.end.y).toBe(model.box.top);
  });

  it("stacks one layer per pillar, in the order given, the first at the bottom", () => {
    expect(model.layers.map((layer) => [layer.key, layer.area])).toEqual([
      ["health", "body"],
      ["social", "social"],
      ["learning", "learning"],
    ]);
    for (const layer of model.layers) {
      expect(layer.fill).toMatch(/^M/);
      expect(layer.line).toMatch(/^M/);
    }
    expect(model.totals).toEqual([140, 162, 190, 307]);
  });

  it("ends on the current total, written at the last week, with round gridlines below it", () => {
    expect(model.end.total).toBe(307);
    expect(model.end.x).toBeCloseTo(model.box.right);
    expect(model.valueTicks.map((tick) => tick.value)).toEqual([100, 200, 300]);
    expect(model.end.y).toBeLessThan(model.valueTicks.at(-1)?.y ?? 0);
    expect(model.end.y).toBeGreaterThanOrEqual(model.box.top);
  });

  it("labels each month that starts inside the weeks, under the axis", () => {
    expect(model.monthTicks.map((tick) => tick.label)).toEqual([
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
    ]);
    for (const tick of model.monthTicks) {
      expect(tick.x).toBeGreaterThanOrEqual(model.box.left);
      expect(tick.x).toBeLessThanOrEqual(model.box.right);
    }
  });

  it("orders the weeks from the oldest, whatever their order on arrival", () => {
    const reversed = stackedAreaModel({
      layers: LAYERS,
      weeks: [...WEEKS].reverse(),
      width: WIDTH,
    });

    expect(reversed?.weeks.map((entry) => entry.label)).toEqual(
      WEEKS.map((entry) => entry.label),
    );
    expect(reversed?.positions).toEqual(model.positions);
  });

  it("draws nothing for fewer than two weeks or when every total is zero", () => {
    expect(
      stackedAreaModel({
        layers: LAYERS,
        weeks: WEEKS.slice(0, 1),
        width: WIDTH,
      }),
    ).toBeNull();
    expect(
      stackedAreaModel({
        layers: LAYERS,
        weeks: WEEKS.map((entry) => ({ ...entry, values: [0, 0, 0] })),
        width: WIDTH,
      }),
    ).toBeNull();
  });
});
