import {
  DEFAULT_CHART_STYLE,
  bandScaleOf,
  plotBoxOf,
  valueScaleOf,
  valueTicksOf,
  type ChartSize,
  type ChartStyle,
  type PlotBox,
  type ValueTick,
} from "./chart-geometry";

export type StackTone = "strongest" | "strong" | "soft" | "softest";

export interface ChartSegment {
  readonly key: string;
  readonly value: number;
  readonly tone: StackTone;
}

export interface ChartBar {
  readonly key: string;
  readonly label: string;
  readonly title: string;
  readonly value: number;
  readonly valueText: string;
  readonly low?: number;
  readonly segments?: readonly ChartSegment[];
}

export interface PlottedSegment {
  readonly key: string;
  readonly tone: StackTone;
  readonly y: number;
  readonly height: number;
}

export interface ChartLimit {
  readonly value: number;
  readonly label: string;
}

export interface BarChartInput {
  readonly bars: readonly ChartBar[];
  readonly limit?: ChartLimit | undefined;
  readonly width: number;
  readonly size: ChartSize;
  readonly style?: ChartStyle;
}

export interface PlottedBar extends ChartBar {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly center: number;
  readonly labelled: boolean;
  readonly emphasized: boolean;
  readonly plottedSegments: readonly PlottedSegment[];
}

export interface BarChartModel {
  readonly box: PlotBox;
  readonly valueTicks: readonly ValueTick[];
  readonly bars: readonly PlottedBar[];
  readonly limitY: number | null;
  readonly limitLabelY: number | null;
}

export const MINIMUM_BARS = 2;

function labelStep(count: number, box: PlotBox, style: ChartStyle): number {
  const room = Math.floor(box.width / (style.metrics.tickSpacing / 2));
  return Math.max(1, Math.ceil(count / Math.max(1, room)));
}

function tallestUnderTheLabel(
  bars: readonly ChartBar[],
  rightEdges: readonly number[],
  limit: ChartLimit,
  box: PlotBox,
  style: ChartStyle,
): number {
  const labelLeft =
    box.right - limit.label.length * style.metrics.tickCharacter;
  return bars.reduce(
    (tallest, bar, index) =>
      (rightEdges[index] ?? box.left) > labelLeft
        ? Math.max(tallest, bar.value)
        : tallest,
    0,
  );
}

function valueLeavingRoomAbove(
  value: number,
  box: PlotBox,
  style: ChartStyle,
): number {
  const labelRoom = style.metrics.labelGap + style.metrics.tickHeight;
  return value / (1 - Math.min(labelRoom, box.height / 2) / box.height);
}

export function barChartModel(input: BarChartInput): BarChartModel | null {
  const { bars, limit } = input;
  if (bars.length < MINIMUM_BARS) {
    return null;
  }
  const style = input.style ?? DEFAULT_CHART_STYLE;
  const box = plotBoxOf(input.width, input.size, style);
  const x = bandScaleOf(
    bars.map((bar) => bar.key),
    box,
    style,
  );
  const width = Math.min(x.bandwidth(), style.metrics.barMax);
  const centers = bars.map(
    (bar) => (x(bar.key) ?? box.left) + x.bandwidth() / 2,
  );
  const passingUnderTheLabel =
    limit === undefined
      ? 0
      : Math.max(
          0,
          tallestUnderTheLabel(
            bars,
            centers.map((center) => center + width / 2),
            limit,
            box,
            style,
          ),
        );
  const labelSits =
    limit === undefined ? 0 : Math.max(limit.value, passingUnderTheLabel);
  const y = valueScaleOf(
    [
      ...bars.map((bar) => bar.value),
      ...(limit === undefined ? [] : [limit.value]),
      ...(limit !== undefined && passingUnderTheLabel > limit.value
        ? [valueLeavingRoomAbove(passingUnderTheLabel, box, style)]
        : []),
    ],
    box,
    true,
    style,
  );
  const step = labelStep(bars.length, box, style);
  const lastIndex = bars.length - 1;
  return {
    box,
    valueTicks: valueTicksOf(y, box, style),
    bars: bars.map((bar, index) => {
      const center = centers[index] ?? box.left;
      const top = y(Math.max(0, bar.value));
      const bottom =
        bar.low === undefined ? box.bottom : y(Math.max(0, bar.low));
      let stacked = 0;
      const plottedSegments = (bar.segments ?? []).map((segment) => {
        const segmentBottom = y(stacked);
        stacked += Math.max(0, segment.value);
        const segmentTop = y(stacked);
        return {
          key: segment.key,
          tone: segment.tone,
          y: segmentTop,
          height: segmentBottom - segmentTop,
        };
      });
      return {
        ...bar,
        x: center - width / 2,
        y: top,
        width,
        height: Math.max(0, bottom - top),
        center,
        labelled: (lastIndex - index) % step === 0,
        emphasized: index === lastIndex && plottedSegments.length === 0,
        plottedSegments,
      };
    }),
    limitY: limit === undefined ? null : y(limit.value),
    limitLabelY:
      limit === undefined ? null : y(labelSits) - style.metrics.labelGap,
  };
}
