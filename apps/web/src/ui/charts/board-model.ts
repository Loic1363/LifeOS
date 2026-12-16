import { scaleLinear } from "d3-scale";
import {
  DEFAULT_CHART_STYLE,
  timeScaleOf,
  type ChartStyle,
  type PlotBox,
  type TimeTick,
  type ValueTick,
} from "./chart-geometry";
import {
  dayTicksOf,
  drawnValues,
  overlayExtent,
  overlayLine,
  overlayModel,
  type OverlayLine,
  type OverlayModel,
  type OverlaySeries,
} from "./overlay-model";

export interface RowSeries extends OverlaySeries {
  readonly fromZero: boolean;
  readonly formatTick: (value: number) => string;
}

export interface BoardBoxInput {
  readonly outerWidth: number;
  readonly outerHeight: number;
  readonly dated: boolean;
  readonly style?: ChartStyle;
}

export interface SeriesRowInput {
  readonly series: RowSeries;
  readonly days: readonly Date[];
  readonly width: number;
  readonly dated: boolean;
  readonly style?: ChartStyle;
}

export interface SeriesRowModel {
  readonly box: PlotBox;
  readonly positions: readonly number[];
  readonly valueTicks: readonly ValueTick[];
  readonly timeTicks: readonly TimeTick[];
  readonly line: OverlayLine;
}

export interface BoardInput {
  readonly series: readonly OverlaySeries[];
  readonly days: readonly Date[];
  readonly width: number;
  readonly height: number;
  readonly style?: ChartStyle;
}

const NO_JOINED_GAP = 0;

export function boardBoxOf({
  outerWidth,
  outerHeight,
  dated,
  style: { metrics } = DEFAULT_CHART_STYLE,
}: BoardBoxInput): PlotBox {
  const left = metrics.axisWidth;
  const right = Math.max(left + 1, outerWidth - metrics.inset);
  const top = metrics.inset;
  const bottom = outerHeight - metrics.inset - (dated ? metrics.axisHeight : 0);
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

export function boardModel({
  series,
  days,
  width,
  height,
  style = DEFAULT_CHART_STYLE,
}: BoardInput): OverlayModel | null {
  return overlayModel({
    series,
    days,
    width,
    style,
    box: boardBoxOf({
      outerWidth: width,
      outerHeight: height,
      dated: true,
      style,
    }),
    longestJoinedGap: NO_JOINED_GAP,
  });
}

function valueDomainOf(
  lowest: number,
  highest: number,
  fromZero: boolean,
): [number, number] {
  if (lowest < highest) {
    return [lowest, highest];
  }
  return fromZero ? [0, 1] : [lowest - 1, highest + 1];
}

export function seriesRowModel({
  series,
  days,
  width,
  dated,
  style = DEFAULT_CHART_STYLE,
}: SeriesRowInput): SeriesRowModel | null {
  const from = days[0];
  const to = days.at(-1);
  const extent = overlayExtent(series);
  if (from === undefined || to === undefined || extent === null) {
    return null;
  }
  const { heightSeriesRow, axisHeight, tickSpacing } = style.metrics;
  const box = boardBoxOf({
    outerWidth: width,
    outerHeight: heightSeriesRow + (dated ? axisHeight : 0),
    dated,
    style,
  });
  const { highest } = extent;
  const lowest = series.fromZero ? 0 : extent.lowest;
  const flat = lowest === highest;
  const y = scaleLinear()
    .domain(valueDomainOf(lowest, highest, series.fromZero))
    .range([box.bottom, box.top]);
  const x = timeScaleOf({ from, to }, box);
  const positions = days.map((day) => x(day));
  return {
    box,
    positions,
    valueTicks: (flat ? [highest] : [highest, lowest]).map((value) => ({
      value,
      y: y(value),
    })),
    timeTicks: dated ? dayTicksOf(x, box, tickSpacing) : [],
    line: overlayLine({
      series,
      positions,
      heights: drawnValues(series).map((value) =>
        value === null ? null : y(value),
      ),
      longestJoinedGap: NO_JOINED_GAP,
      curve: style.curve,
    }),
  };
}
