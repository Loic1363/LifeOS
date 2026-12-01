import { scaleLinear } from "d3-scale";
import { area, curveLinear, curveMonotoneX, line } from "d3-shape";
import { timeDay, timeMonth } from "d3-time";
import { formatMonth, type AreaName } from "../../style";
import {
  DEFAULT_CHART_STYLE,
  timeDomainOf,
  timeScaleOf,
  type ChartStyle,
  type PlotBox,
} from "./chart-geometry";

export interface StackedAreaLayer {
  readonly key: string;
  readonly label: string;
  readonly area: AreaName;
}

export interface StackedAreaWeek {
  readonly date: Date;
  readonly label: string;
  readonly values: readonly number[];
}

export interface StackedLayerPaths {
  readonly key: string;
  readonly area: AreaName;
  readonly fill: string;
  readonly line: string;
}

export interface StackedValueTick {
  readonly value: number;
  readonly y: number;
}

export interface StackedMonthTick {
  readonly x: number;
  readonly label: string;
}

export interface StackedEnd {
  readonly x: number;
  readonly y: number;
  readonly total: number;
}

export interface StackedAreaModel {
  readonly box: PlotBox;
  readonly weeks: readonly StackedAreaWeek[];
  readonly layers: readonly StackedLayerPaths[];
  readonly valueTicks: readonly StackedValueTick[];
  readonly monthTicks: readonly StackedMonthTick[];
  readonly positions: readonly number[];
  readonly totals: readonly number[];
  readonly end: StackedEnd;
}

export interface StackedAreaInput {
  readonly layers: readonly StackedAreaLayer[];
  readonly weeks: readonly StackedAreaWeek[];
  readonly width: number;
  readonly style?: ChartStyle;
}

export const MINIMUM_STACKED_WEEKS = 2;
const ROUND_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
const MOST_VALUE_TICKS = 3;

const CURVES = {
  smooth: curveMonotoneX,
  straight: curveLinear,
} as const;

interface StackedPoint {
  readonly date: Date;
  readonly low: number;
  readonly high: number;
}

export function roundStep(highest: number): number {
  return (
    ROUND_STEPS.find(
      (step) => Math.floor(highest / step) <= MOST_VALUE_TICKS,
    ) ?? Math.ceil(highest / MOST_VALUE_TICKS)
  );
}

export function roundValueTicks(highest: number): readonly number[] {
  if (highest <= 0) {
    return [];
  }
  const step = roundStep(highest);
  const count = Math.floor(highest / step);
  return Array.from({ length: count }, (_, index) => (index + 1) * step);
}

export function stackedBoxOf(
  outerWidth: number,
  { metrics }: ChartStyle = DEFAULT_CHART_STYLE,
): PlotBox {
  const outerHeight = metrics.stackedHeight;
  const left = metrics.axisWidth;
  const right = Math.max(left + 1, outerWidth - metrics.trendInset);
  const top = metrics.inset + metrics.tickHeight + metrics.labelGap;
  const bottom = outerHeight - metrics.axisHeight;
  return {
    outerWidth,
    outerHeight,
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

function totalOf(week: StackedAreaWeek): number {
  return week.values.reduce((sum, value) => sum + value, 0);
}

function stackedPoints(
  weeks: readonly StackedAreaWeek[],
  layerIndex: number,
): StackedPoint[] {
  return weeks.map((week) => {
    const low = week.values
      .slice(0, layerIndex)
      .reduce((sum, value) => sum + value, 0);
    return {
      date: week.date,
      low,
      high: low + (week.values[layerIndex] ?? 0),
    };
  });
}

export function stackedAreaModel({
  layers,
  weeks,
  width,
  style = DEFAULT_CHART_STYLE,
}: StackedAreaInput): StackedAreaModel | null {
  const ordered = [...weeks].sort(
    (left, right) => left.date.getTime() - right.date.getTime(),
  );
  const domain = timeDomainOf(ordered.map((week) => week.date));
  const latest = ordered.at(-1);
  const totals = ordered.map(totalOf);
  if (
    domain === null ||
    latest === undefined ||
    ordered.length < MINIMUM_STACKED_WEEKS ||
    totals.every((total) => total === 0)
  ) {
    return null;
  }
  const box = stackedBoxOf(width, style);
  const x = timeScaleOf(domain, box);
  const highest = Math.max(...totals);
  const ticks = roundValueTicks(highest);
  const top = Math.max(highest, ticks.at(-1) ?? 0);
  const y = scaleLinear()
    .domain([0, top * (1 + style.proportions.valuePadding)])
    .range([box.bottom, box.top]);
  const curve = CURVES[style.curve];
  const fill = area<StackedPoint>()
    .x((point) => x(point.date))
    .y0((point) => y(point.low))
    .y1((point) => y(point.high))
    .curve(curve);
  const edge = line<StackedPoint>()
    .x((point) => x(point.date))
    .y((point) => y(point.high))
    .curve(curve);
  const months = timeMonth.range(
    timeMonth.ceil(domain.from),
    timeDay.offset(domain.to, 1),
  );
  const latestTotal = totals.at(-1) ?? 0;
  return {
    box,
    weeks: ordered,
    layers: layers.map((layer, index) => {
      const points = stackedPoints(ordered, index);
      return {
        key: layer.key,
        area: layer.area,
        fill: fill(points) ?? "",
        line: edge(points) ?? "",
      };
    }),
    valueTicks: ticks.map((value) => ({ value, y: y(value) })),
    monthTicks: months.map((month) => ({
      x: x(month),
      label: formatMonth(month),
    })),
    positions: ordered.map((week) => x(week.date)),
    totals,
    end: { x: x(latest.date), y: y(latestTotal), total: latestTotal },
  };
}
