import {
  scaleBand,
  scaleLinear,
  scaleTime,
  type ScaleBand,
  type ScaleLinear,
  type ScaleTime,
} from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import { timeDay } from "d3-time";
import {
  chartMetricsPx,
  chartProportions,
  formatDayMonth,
  formatMonth,
  formatMonthYear,
} from "../../style";

export type ChartSize = "sm" | "md" | "lg" | "xl";

export interface TimePoint {
  readonly date: Date;
  readonly value: number;
}

export interface BandPoint {
  readonly date: Date;
  readonly low: number;
  readonly high: number;
}

export interface TimeDomain {
  readonly from: Date;
  readonly to: Date;
}

export interface PlotBox {
  readonly outerWidth: number;
  readonly outerHeight: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface ValueTick {
  readonly value: number;
  readonly y: number;
}

export interface TimeTick {
  readonly date: Date;
  readonly x: number;
  readonly label: string;
}

export type TimeScale = ScaleTime<number, number>;
export type ValueScale = ScaleLinear<number, number>;
export type BandScale = ScaleBand<string>;

const HEIGHTS: Readonly<Record<ChartSize, number>> = {
  sm: chartMetricsPx.heightSm,
  md: chartMetricsPx.heightMd,
  lg: chartMetricsPx.heightLg,
  xl: chartMetricsPx.heightXl,
};

const MONTH_LABELS_FROM_DAYS = 150;
const MINIMUM_TICKS = 2;
const TICK_RETRY_FACTOR = 4;

export function plotBoxOf(outerWidth: number, size: ChartSize): PlotBox {
  const outerHeight = HEIGHTS[size];
  const left = chartMetricsPx.axisWidth;
  const right = Math.max(left + 1, outerWidth - chartMetricsPx.inset);
  const top = chartMetricsPx.inset;
  const bottom = outerHeight - chartMetricsPx.axisHeight;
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

export function isWithin(domain: TimeDomain, date: Date): boolean {
  return date >= domain.from && date <= domain.to;
}

export function timeDomainOf(dates: readonly Date[]): TimeDomain | null {
  if (dates.length === 0) {
    return null;
  }
  const times = dates.map((date) => date.getTime());
  return {
    from: new Date(Math.min(...times)),
    to: new Date(Math.max(...times)),
  };
}

export function timeScaleOf(domain: TimeDomain, box: PlotBox): TimeScale {
  return scaleTime()
    .domain([domain.from, domain.to])
    .range([box.left, box.right]);
}

function valueTickCount(box: PlotBox): number {
  return Math.max(
    MINIMUM_TICKS,
    Math.floor(box.height / (chartMetricsPx.tickSpacing / 2)),
  );
}

export function valueScaleOf(
  values: readonly number[],
  box: PlotBox,
  fromZero = false,
): ValueScale {
  const highest = Math.max(...values, fromZero ? 0 : -Infinity);
  const lowest = fromZero ? 0 : Math.min(...values);
  const spread = highest - lowest || Math.abs(highest) || 1;
  const padding = spread * chartProportions.valuePadding;
  return scaleLinear()
    .domain([fromZero ? 0 : lowest - padding, highest + padding])
    .nice(valueTickCount(box))
    .range([box.bottom, box.top]);
}

export function valueTicksOf(scale: ValueScale, box: PlotBox): ValueTick[] {
  return scale
    .ticks(valueTickCount(box))
    .map((value) => ({ value, y: scale(value) }));
}

function timeTickLabel(date: Date, index: number, monthly: boolean): string {
  if (!monthly) {
    return formatDayMonth(date);
  }
  return index === 0 || date.getMonth() === 0
    ? formatMonthYear(date)
    : formatMonth(date);
}

export function timeTicksOf(
  scale: TimeScale,
  box: PlotBox,
  tickSpacing: number = chartMetricsPx.tickSpacing,
): TimeTick[] {
  const [from, to] = scale.domain();
  const monthly =
    from !== undefined &&
    to !== undefined &&
    timeDay.count(from, to) > MONTH_LABELS_FROM_DAYS;
  const count = Math.max(MINIMUM_TICKS, Math.floor(box.width / tickSpacing));
  let dates = scale.ticks(count);
  for (
    let wanted = count + 1;
    dates.length < MINIMUM_TICKS && wanted <= count * TICK_RETRY_FACTOR;
    wanted += 1
  ) {
    dates = scale.ticks(wanted);
  }
  return dates.map((date, index) => ({
    date,
    x: scale(date),
    label: timeTickLabel(date, index, monthly),
  }));
}

export function linePathOf(
  points: readonly TimePoint[],
  x: TimeScale,
  y: ValueScale,
): string {
  return (
    line<TimePoint>()
      .x((point) => x(point.date))
      .y((point) => y(point.value))
      .curve(curveMonotoneX)([...points]) ?? ""
  );
}

export function bandPathOf(
  points: readonly BandPoint[],
  x: TimeScale,
  y: ValueScale,
): string {
  return (
    area<BandPoint>()
      .x((point) => x(point.date))
      .y0((point) => y(point.low))
      .y1((point) => y(point.high))
      .curve(curveMonotoneX)([...points]) ?? ""
  );
}

export function bandScaleOf(keys: readonly string[], box: PlotBox): BandScale {
  return scaleBand()
    .domain(keys)
    .range([box.left, box.right])
    .paddingInner(chartProportions.barGap)
    .paddingOuter(chartProportions.barEdge);
}

export function nearestIndex(positions: readonly number[], x: number): number {
  let nearest = 0;
  let distance = Infinity;
  positions.forEach((position, index) => {
    const gap = Math.abs(position - x);
    if (gap < distance) {
      nearest = index;
      distance = gap;
    }
  });
  return nearest;
}

export function calendarDaysOf(domain: TimeDomain): Date[] {
  return timeDay.range(
    timeDay.floor(domain.from),
    timeDay.offset(timeDay.floor(domain.to), 1),
  );
}

export function sameCalendarDay(left: Date, right: Date): boolean {
  return timeDay.floor(left).getTime() === timeDay.floor(right).getTime();
}
