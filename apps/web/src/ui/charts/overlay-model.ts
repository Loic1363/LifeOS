import { scaleLinear } from "d3-scale";
import { curveLinear, curveMonotoneX, line } from "d3-shape";
import type { AreaName } from "../../style";
import {
  DEFAULT_CHART_STYLE,
  timeScaleOf,
  timeTicksOf,
  type ChartStyle,
  type PlotBox,
  type TimeTick,
} from "./chart-geometry";

export const LINE_PATTERNS = ["solid", "dashed", "dotted"] as const;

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
}

export const LONGEST_JOINED_GAP_DAYS = 3;

const CURVES = {
  smooth: curveMonotoneX,
  straight: curveLinear,
} as const;

interface IndexedPoint extends OverlayPoint {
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

function joinedRuns(
  points: readonly IndexedPoint[],
): readonly (readonly IndexedPoint[])[] {
  const runs: IndexedPoint[][] = [];
  for (const point of points) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (
      run !== undefined &&
      last !== undefined &&
      point.index - last.index - 1 <= LONGEST_JOINED_GAP_DAYS
    ) {
      run.push(point);
    } else {
      runs.push([point]);
    }
  }
  return runs;
}

export function overlayModel({
  series,
  days,
  width,
  style = DEFAULT_CHART_STYLE,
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
  const box = overlayBoxOf(width, style);
  const x = timeScaleOf({ from, to }, box);
  const positions = days.map((day) => x(day));
  const pathOf = line<IndexedPoint>()
    .x((point) => point.x)
    .y((point) => point.y)
    .curve(CURVES[style.curve]);
  return {
    box,
    positions,
    guides: [box.top, box.top + box.height / 2, box.bottom],
    timeTicks: timeTicksOf(x, box, style.metrics.tickSpacing),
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
      const points = heights.flatMap((height, day) =>
        height === null
          ? []
          : [{ index: day, x: positions[day] ?? 0, y: height }],
      );
      const runs = joinedRuns(points);
      return {
        key: each.key,
        area: each.area,
        pattern: each.pattern,
        paths: runs
          .filter((run) => run.length > 1)
          .map((run) => pathOf([...run]) ?? ""),
        dots: runs.filter((run) => run.length === 1).flat(),
        heights,
      };
    }),
  };
}
