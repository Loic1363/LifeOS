import { chartMetricsPx } from "../../style";
import {
  linePathOf,
  timeDomainOf,
  timeScaleOf,
  timeTicksOf,
  valueScaleOf,
  type PlotBox,
  type TimePoint,
  type TimeTick,
} from "./chart-geometry";

export type TrendChartSize = "sm" | "tall";

export interface TrendChartInput {
  readonly points: readonly TimePoint[];
  readonly width: number;
  readonly size?: TrendChartSize;
}

const TREND_HEIGHTS_PX: Readonly<Record<TrendChartSize, number>> = {
  sm: chartMetricsPx.heightSm,
  tall: chartMetricsPx.trendHeightTall,
};

const TALL_TREND_TICKS_MAX = 6;

function tickSpacingOf(size: TrendChartSize, box: PlotBox): number {
  return size === "sm"
    ? chartMetricsPx.tickSpacing
    : Math.max(
        chartMetricsPx.trendTickSpacing,
        box.width / TALL_TREND_TICKS_MAX,
      );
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
): PlotBox {
  const outerHeight = TREND_HEIGHTS_PX[size];
  const left = chartMetricsPx.trendInset;
  const right = Math.max(left + 1, outerWidth - chartMetricsPx.trendInset);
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
  const box = trendBoxOf(input.width, input.size);
  const x = timeScaleOf(domain, box);
  const y = valueScaleOf(
    points.map((point) => point.value),
    box,
  );
  return {
    box,
    path: linePathOf(points, x, y),
    latest: { x: x(last.date), y: y(last.value) },
    timeTicks: timeTicksOf(x, box, tickSpacingOf(input.size ?? "sm", box)),
  };
}
