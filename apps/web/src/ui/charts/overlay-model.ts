import { scaleLinear } from "d3-scale";
import { curveLinear, curveMonotoneX, line } from "d3-shape";
import { timeDay } from "d3-time";
import type { AreaName } from "../../style";
import {
  DEFAULT_CHART_STYLE,
  timeScaleOf,
  timeTicksOf,
  type ChartStyle,
  type PlotBox,
  type TimeScale,
  type TimeTick,
} from "./chart-geometry";

export const LINE_PATTERNS = [
  "solid",
  "dashed",
  "dotted",
  "dashDotted",
  "shortDashed",
  "dotDotDashed",
] as const;

export type LinePattern = (typeof LINE_PATTERNS)[number];
export type OverlayArea = AreaName | "neutral";

export interface OverlaySeries {
  readonly key: string;
  readonly label: string;
  readonly area: OverlayArea;
  readonly pattern: LinePattern;
  readonly values: readonly (number | null)[];
  readonly averages: readonly (number | null)[] | null;
  readonly formatValue: (value: number) => string;
}

export interface OverlayExtent {
  readonly lowest: number;
  readonly highest: number;
}

export interface OverlayPoint {
  readonly x: number;
  readonly y: number;
}

export interface OverlayLine {
  readonly key: string;
  readonly area: OverlayArea;
  readonly pattern: LinePattern;
  readonly paths: readonly string[];
  readonly dots: readonly OverlayPoint[];
  readonly heights: readonly (number | null)[];
}

export interface OverlayModel {
  readonly box: PlotBox;
  readonly positions: readonly number[];
  readonly guides: readonly number[];
  readonly timeTicks: readonly TimeTick[];
  readonly lines: readonly OverlayLine[];
}

export interface OverlayInput {
  readonly series: readonly OverlaySeries[];
  readonly days: readonly Date[];
  readonly width: number;
  readonly style?: ChartStyle;
  readonly box?: PlotBox;
  readonly longestJoinedGap?: number;
}

export const LONGEST_JOINED_GAP_DAYS = 3;

export const CURVES = {
  smooth: curveMonotoneX,
  straight: curveLinear,
} as const;

export function dayTicksOf(
  scale: TimeScale,
  box: PlotBox,
  { metrics, wording }: Pick<ChartStyle, "metrics" | "wording">,
): TimeTick[] {
  return timeTicksOf(scale, box, metrics.tickSpacing, wording).filter(
    ({ date }) => timeDay.floor(date).getTime() === date.getTime(),
  );
}

export interface IndexedPoint extends OverlayPoint {
  readonly index: number;
}

export function drawnValues(
  series: Pick<OverlaySeries, "values" | "averages">,
): readonly (number | null)[] {
  return series.averages ?? series.values;
}

export function overlayExtent(
  series: Pick<OverlaySeries, "values" | "averages">,
): OverlayExtent | null {
  const present = drawnValues(series).filter((value) => value !== null);
  return present.length === 0
    ? null
    : { lowest: Math.min(...present), highest: Math.max(...present) };
}

export function overlayBoxOf(
  outerWidth: number,
  { metrics }: ChartStyle = DEFAULT_CHART_STYLE,
): PlotBox {
  const outerHeight = metrics.heightLg;
  const left = metrics.inset;
  const right = Math.max(left + 1, outerWidth - metrics.inset);
  const top = metrics.inset;
  const bottom = outerHeight - metrics.axisHeight - metrics.inset;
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

export function joinedRuns(
  points: readonly IndexedPoint[],
  longestJoinedGap: number,
): readonly (readonly IndexedPoint[])[] {
  const runs: IndexedPoint[][] = [];
  for (const point of points) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (
      run !== undefined &&
      last !== undefined &&
      point.index - last.index - 1 <= longestJoinedGap
    ) {
      run.push(point);
    } else {
      runs.push([point]);
    }
  }
  return runs;
}

export function pointsAt(
  positions: readonly number[],
  heights: readonly (number | null)[],
): readonly IndexedPoint[] {
  return heights.flatMap((height, day) =>
    height === null ? [] : [{ index: day, x: positions[day] ?? 0, y: height }],
  );
}

export interface LineThrough {
  readonly series: Pick<OverlaySeries, "key" | "area" | "pattern">;
  readonly positions: readonly number[];
  readonly heights: readonly (number | null)[];
  readonly longestJoinedGap: number;
  readonly curve: ChartStyle["curve"];
}

export function overlayLine({
  series: { key, area, pattern },
  positions,
  heights,
  longestJoinedGap,
  curve,
}: LineThrough): OverlayLine {
  const pathOf = line<IndexedPoint>()
    .x((point) => point.x)
    .y((point) => point.y)
    .curve(CURVES[curve]);
  const runs = joinedRuns(pointsAt(positions, heights), longestJoinedGap);
  return {
    key,
    area,
    pattern,
    paths: runs
      .filter((run) => run.length > 1)
      .map((run) => pathOf([...run]) ?? ""),
    dots: runs.filter((run) => run.length === 1).flat(),
    heights,
  };
}

export function overlayModel({
  series,
  days,
  width,
  style = DEFAULT_CHART_STYLE,
  box = overlayBoxOf(width, style),
  longestJoinedGap = LONGEST_JOINED_GAP_DAYS,
}: OverlayInput): OverlayModel | null {
  const from = days[0];
  const to = days.at(-1);
  const extents = series.map(overlayExtent);
  if (
    from === undefined ||
    to === undefined ||
    extents.every((extent) => extent === null)
  ) {
    return null;
  }
  const x = timeScaleOf({ from, to }, box);
  const positions = days.map((day) => x(day));
  return {
    box,
    positions,
    guides: [box.top, box.top + box.height / 2, box.bottom],
    timeTicks: dayTicksOf(x, box, style),
    lines: series.map((each, index) => {
      const extent = extents[index] ?? null;
      const flat = extent !== null && extent.lowest === extent.highest;
      const y = scaleLinear()
        .domain(extent === null ? [0, 1] : [extent.lowest, extent.highest])
        .range([box.bottom, box.top]);
      const heights = drawnValues(each).map((value) => {
        if (value === null) {
          return null;
        }
        return flat ? box.top + box.height / 2 : y(value);
      });
      return overlayLine({
        series: each,
        positions,
        heights,
        longestJoinedGap,
        curve: style.curve,
      });
    }),
  };
}
