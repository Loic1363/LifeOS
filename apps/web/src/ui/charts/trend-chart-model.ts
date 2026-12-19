import {
  DEFAULT_CHART_STYLE,
  linePathOf,
  timeDomainOf,
  timeScaleOf,
  timeTicksOf,
  valueScaleOf,
  type ChartStyle,
  type PlotBox,
  type TimePoint,
  type TimeTick,
} from "./chart-geometry";

export type TrendChartSize = "sm" | "tall";

export interface TrendChartInput {
  readonly points: readonly TimePoint[];
  readonly width: number;
  readonly size?: TrendChartSize;
  readonly style?: ChartStyle;
}

const TALL_TREND_TICKS_MAX = 6;

function tickSpacingOf(
  size: TrendChartSize,
  box: PlotBox,
  { metrics }: ChartStyle,
): number {
  return size === "sm"
    ? metrics.tickSpacing
    : Math.max(metrics.trendTickSpacing, box.width / TALL_TREND_TICKS_MAX);
}

export interface TrendPosition {
  readonly x: number;
  readonly y: number;
}

export interface TrendChartModel {
  readonly box: PlotBox;
  readonly path: string;
  readonly latest: TrendPosition;
  readonly timeTicks: readonly TimeTick[];
}

export const MINIMUM_TREND_POINTS = 2;

export function trendBoxOf(
  outerWidth: number,
  size: TrendChartSize = "sm",
  { metrics }: ChartStyle = DEFAULT_CHART_STYLE,
): PlotBox {
  const outerHeight =
    size === "sm" ? metrics.heightSm : metrics.trendHeightTall;
  const left = metrics.trendInset;
  const right = Math.max(left + 1, outerWidth - metrics.trendInset);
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

function oldestFirst(points: readonly TimePoint[]): TimePoint[] {
  return [...points].sort(
    (left, right) => left.date.getTime() - right.date.getTime(),
  );
}

export function trendChartModel(
  input: TrendChartInput,
): TrendChartModel | null {
  const points = oldestFirst(input.points);
  const domain = timeDomainOf(points.map((point) => point.date));
  const last = points.at(-1);
  if (
    domain === null ||
    last === undefined ||
    points.length < MINIMUM_TREND_POINTS ||
    domain.from.getTime() === domain.to.getTime()
  ) {
    return null;
  }
  const style = input.style ?? DEFAULT_CHART_STYLE;
  const box = trendBoxOf(input.width, input.size, style);
  const x = timeScaleOf(domain, box);
  const y = valueScaleOf(
    points.map((point) => point.value),
    box,
    false,
    style,
  );
  return {
    box,
    path: linePathOf(points, x, y, style),
    latest: { x: x(last.date), y: y(last.value) },
    timeTicks: timeTicksOf(
      x,
      box,
      tickSpacingOf(input.size ?? "sm", box, style),
      style.wording,
    ),
  };
}
