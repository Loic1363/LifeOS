import {
  scaleBand,
  scaleLinear,
  scaleTime,
  type ScaleBand,
  type ScaleLinear,
  type ScaleTime,
} from "d3-scale";
import { area, curveLinear, curveMonotoneX, line } from "d3-shape";
import { timeDay } from "d3-time";
import {
  defaultScale,
  type ChartCurveVariant,
  type Theme,
  type ThemeScale,
  englishWording,
  type Wording,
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

export interface ChartStyle {
  readonly metrics: ThemeScale["chartMetricsPx"];
  readonly proportions: ThemeScale["chartProportions"];
  readonly curve: ChartCurveVariant;
  readonly wording: Wording;
}

export const DEFAULT_CHART_STYLE: ChartStyle = {
  metrics: defaultScale.chartMetricsPx,
  proportions: defaultScale.chartProportions,
  curve: "smooth",
  wording: englishWording,
};

export function chartStyleOf(theme: Theme, wording: Wording): ChartStyle {
  return {
    metrics: theme.scale.chartMetricsPx,
    proportions: theme.scale.chartProportions,
    curve: theme.variants.chartCurve,
    wording,
  };
}

const CURVES = {
  smooth: curveMonotoneX,
  straight: curveLinear,
} as const;

function heightOf(size: ChartSize, metrics: ChartStyle["metrics"]): number {
  const heights: Readonly<Record<ChartSize, number>> = {
    sm: metrics.heightSm,
    md: metrics.heightMd,
    lg: metrics.heightLg,
    xl: metrics.heightXl,
  };
  return heights[size];
}

const MONTH_LABELS_FROM_DAYS = 150;
const MINIMUM_TICKS = 2;
const TICK_RETRY_FACTOR = 4;

export function plotBoxOf(
  outerWidth: number,
  size: ChartSize,
  { metrics }: ChartStyle = DEFAULT_CHART_STYLE,
): PlotBox {
  const outerHeight = heightOf(size, metrics);
  const left = metrics.axisWidth;
  const right = Math.max(left + 1, outerWidth - metrics.inset);
  const top = metrics.inset;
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

function valueTickCount(box: PlotBox, { metrics }: ChartStyle): number {
  return Math.max(
    MINIMUM_TICKS,
    Math.floor(box.height / (metrics.tickSpacing / 2)),
  );
}

export function valueScaleOf(
  values: readonly number[],
  box: PlotBox,
  fromZero = false,
  style: ChartStyle = DEFAULT_CHART_STYLE,
): ValueScale {
  const highest = Math.max(...values, fromZero ? 0 : -Infinity);
  const lowest = fromZero ? 0 : Math.min(...values);
  const spread = highest - lowest || Math.abs(highest) || 1;
  const padding = spread * style.proportions.valuePadding;
  return scaleLinear()
    .domain([fromZero ? 0 : lowest - padding, highest + padding])
    .nice(valueTickCount(box, style))
    .range([box.bottom, box.top]);
}

export function valueTicksOf(
  scale: ValueScale,
  box: PlotBox,
  style: ChartStyle = DEFAULT_CHART_STYLE,
): ValueTick[] {
  return scale
    .ticks(valueTickCount(box, style))
    .map((value) => ({ value, y: scale(value) }));
}

function timeTickLabel(
  date: Date,
  index: number,
  monthly: boolean,
  { formats }: Wording,
): string {
  const { formatDayMonth, formatMonth, formatMonthYear } = formats;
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
  tickSpacing: number = DEFAULT_CHART_STYLE.metrics.tickSpacing,
  wording: Wording = DEFAULT_CHART_STYLE.wording,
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
    label: timeTickLabel(date, index, monthly, wording),
  }));
}

export function linePathOf(
  points: readonly TimePoint[],
  x: TimeScale,
  y: ValueScale,
  { curve }: ChartStyle = DEFAULT_CHART_STYLE,
): string {
  return (
    line<TimePoint>()
      .x((point) => x(point.date))
      .y((point) => y(point.value))
      .curve(CURVES[curve])([...points]) ?? ""
  );
}

export function placedLinePathOf(
  points: readonly { readonly x: number; readonly y: number }[],
  curve: ChartCurveVariant = DEFAULT_CHART_STYLE.curve,
): string {
  return (
    line<{ readonly x: number; readonly y: number }>()
      .x((point) => point.x)
      .y((point) => point.y)
      .curve(CURVES[curve])([...points]) ?? ""
  );
}

export function bandPathOf(
  points: readonly BandPoint[],
  x: TimeScale,
  y: ValueScale,
  { curve }: ChartStyle = DEFAULT_CHART_STYLE,
): string {
  return (
    area<BandPoint>()
      .x((point) => x(point.date))
      .y0((point) => y(point.low))
      .y1((point) => y(point.high))
      .curve(CURVES[curve])([...points]) ?? ""
  );
}

export function bandScaleOf(
  keys: readonly string[],
  box: PlotBox,
  { proportions }: ChartStyle = DEFAULT_CHART_STYLE,
): BandScale {
  return scaleBand()
    .domain(keys)
    .range([box.left, box.right])
    .paddingInner(proportions.barGap)
    .paddingOuter(proportions.barEdge);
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
