import {
  DEFAULT_CHART_STYLE,
  bandPathOf,
  calendarDaysOf,
  isWithin,
  linePathOf,
  plotBoxOf,
  sameCalendarDay,
  timeDomainOf,
  timeScaleOf,
  timeTicksOf,
  valueScaleOf,
  valueTicksOf,
  type BandPoint,
  type ChartSize,
  type ChartStyle,
  type PlotBox,
  type TimeDomain,
  type TimePoint,
  type TimeScale,
  type TimeTick,
  type ValueScale,
  type ValueTick,
} from "./chart-geometry";
import {
  bandBoundsAt,
  corridorSideOf,
  splitAtCorridor,
  type CorridorSide,
} from "./corridor-segments";

export type LineTone = "strong" | "muted" | "projection";

export type ChartCursor = "points" | "days";

export interface LineSeries {
  readonly id: string;
  readonly label: string;
  readonly points: readonly TimePoint[];
  readonly tone?: LineTone;
  readonly dashed?: boolean;
}

export interface LineChartBand {
  readonly label: string;
  readonly points: readonly BandPoint[];
}

export interface ChartReference {
  readonly value: number;
  readonly label: string;
  readonly widensScale?: boolean;
}

export interface ChartAnnotation {
  readonly date: Date;
  readonly value: number;
  readonly label: string;
}

export interface ChartMarker {
  readonly date: Date;
  readonly label: string;
}

export interface LineChartInput {
  readonly series: readonly LineSeries[];
  readonly band?: LineChartBand | undefined;
  readonly reference?: ChartReference | undefined;
  readonly annotations?: readonly ChartAnnotation[] | undefined;
  readonly softDates?: readonly Date[] | undefined;
  readonly markers?: readonly ChartMarker[] | undefined;
  readonly domain?: TimeDomain | undefined;
  readonly cursor?: ChartCursor | undefined;
  readonly markOutsideBand?: boolean | undefined;
  readonly width: number;
  readonly size: ChartSize;
  readonly style?: ChartStyle;
}

export interface PlottedLine {
  readonly id: string;
  readonly path: string;
  readonly tone: LineTone;
  readonly dashed: boolean;
  readonly outside: boolean;
}

export interface PlottedPoint extends TimePoint {
  readonly x: number;
  readonly y: number;
}

export interface ChartStop {
  readonly date: Date;
  readonly x: number;
  readonly y: number;
  readonly value: number | null;
  readonly side: CorridorSide | null;
}

export interface PlottedAnnotation {
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly align: "start" | "end";
}

export interface PlottedMarker {
  readonly label: string;
  readonly x: number;
  readonly align: "start" | "end";
}

export interface LineChartModel {
  readonly box: PlotBox;
  readonly valueTicks: readonly ValueTick[];
  readonly timeTicks: readonly TimeTick[];
  readonly lines: readonly PlottedLine[];
  readonly bandPath: string | null;
  readonly referenceY: number | null;
  readonly points: readonly PlottedPoint[];
  readonly dots: readonly PlottedPoint[];
  readonly stops: readonly ChartStop[];
  readonly annotations: readonly PlottedAnnotation[];
  readonly softDots: readonly PlottedPoint[];
  readonly markers: readonly PlottedMarker[];
}

export const MINIMUM_POINTS = 2;

function everyDate(input: LineChartInput): Date[] {
  return [
    ...input.series.flatMap((line) => line.points.map((point) => point.date)),
    ...(input.band?.points ?? []).map((point) => point.date),
    ...(input.annotations ?? []).map((annotation) => annotation.date),
  ];
}

function visibleValues(input: LineChartInput, domain: TimeDomain): number[] {
  const inside = <Point extends { readonly date: Date }>(
    points: readonly Point[],
  ): Point[] => points.filter((point) => isWithin(domain, point.date));
  const { reference } = input;
  return [
    ...input.series.flatMap((line) =>
      inside(line.points).map((point) => point.value),
    ),
    ...inside(input.band?.points ?? []).flatMap((point) => [
      point.low,
      point.high,
    ]),
    ...inside(input.annotations ?? []).map((annotation) => annotation.value),
    ...(reference?.widensScale === true ? [reference.value] : []),
  ];
}

function bandPointsOf(input: LineChartInput): readonly BandPoint[] {
  return input.band !== undefined && input.band.points.length >= MINIMUM_POINTS
    ? input.band.points
    : [];
}

function plottedLines(
  input: LineChartInput,
  x: TimeScale,
  y: ValueScale,
  style: ChartStyle,
): PlottedLine[] {
  const band = input.markOutsideBand === true ? bandPointsOf(input) : [];
  return input.series.flatMap((line, index) => {
    const base = {
      tone: line.tone ?? "muted",
      dashed: line.dashed ?? false,
    };
    if (index > 0 || band.length === 0) {
      return [
        {
          ...base,
          id: line.id,
          path: linePathOf(line.points, x, y, style),
          outside: false,
        },
      ];
    }
    return splitAtCorridor(line.points, band).map((segment, part) => ({
      ...base,
      id: `${line.id}-${String(part)}`,
      path: linePathOf(segment.points, x, y, style),
      outside: segment.outside,
    }));
  });
}

function sideOf(input: LineChartInput, point: TimePoint): CorridorSide | null {
  const band = bandPointsOf(input);
  return band.length === 0
    ? null
    : corridorSideOf(point.value, bandBoundsAt(band, point.date));
}

function heightBetween(
  points: readonly PlottedPoint[],
  date: Date,
  box: PlotBox,
): number {
  const time = date.getTime();
  const next = points.find((point) => point.date.getTime() >= time);
  const previous = [...points]
    .reverse()
    .find((point) => point.date.getTime() <= time);
  if (previous === undefined || next === undefined) {
    return (previous ?? next)?.y ?? (box.top + box.bottom) / 2;
  }
  const span = next.date.getTime() - previous.date.getTime();
  const share = span === 0 ? 0 : (time - previous.date.getTime()) / span;
  return previous.y + (next.y - previous.y) * share;
}

function stopsOf(
  input: LineChartInput,
  domain: TimeDomain,
  points: readonly PlottedPoint[],
  x: TimeScale,
  box: PlotBox,
): ChartStop[] {
  if (input.cursor !== "days") {
    return points.map((point) => ({
      date: point.date,
      x: point.x,
      y: point.y,
      value: point.value,
      side: sideOf(input, point),
    }));
  }
  return calendarDaysOf(domain).map((date) => {
    const measured = points.find((point) => sameCalendarDay(point.date, date));
    return measured === undefined
      ? {
          date,
          x: x(date),
          y: heightBetween(points, date, box),
          value: null,
          side: null,
        }
      : {
          date,
          x: measured.x,
          y: measured.y,
          value: measured.value,
          side: sideOf(input, measured),
        };
  });
}

export function isSoftDate(
  softDates: readonly Date[] | undefined,
  date: Date,
): boolean {
  return (softDates ?? []).some((soft) => sameCalendarDay(soft, date));
}

export function lineChartModel(input: LineChartInput): LineChartModel | null {
  const domain = input.domain ?? timeDomainOf(everyDate(input));
  const main = input.series[0];
  if (domain === null || main === undefined) {
    return null;
  }
  const visible = main.points.filter((point) => isWithin(domain, point.date));
  if (visible.length < MINIMUM_POINTS) {
    return null;
  }
  const style = input.style ?? DEFAULT_CHART_STYLE;
  const box = plotBoxOf(input.width, input.size, style);
  const x = timeScaleOf(domain, box);
  const y = valueScaleOf(visibleValues(input, domain), box, false, style);
  const [lowest = 0, highest = 0] = y.domain();
  const { reference } = input;
  const middle = (box.left + box.right) / 2;
  const bandPoints = bandPointsOf(input);
  const points = visible.map((point) => ({
    ...point,
    x: x(point.date),
    y: y(point.value),
  }));
  return {
    box,
    valueTicks: valueTicksOf(y, box, style),
    timeTicks: timeTicksOf(x, box, style.metrics.tickSpacing, style.wording),
    lines: plottedLines(input, x, y, style),
    bandPath:
      bandPoints.length === 0 ? null : bandPathOf(bandPoints, x, y, style),
    referenceY:
      reference !== undefined &&
      reference.value >= lowest &&
      reference.value <= highest
        ? y(reference.value)
        : null,
    points,
    dots: input.cursor === "days" ? points : [],
    stops: stopsOf(input, domain, points, x, box),
    annotations: (input.annotations ?? [])
      .filter((annotation) => isWithin(domain, annotation.date))
      .map((annotation) => {
        const position = x(annotation.date);
        return {
          label: annotation.label,
          x: position,
          y: y(annotation.value),
          align: position > middle ? "end" : "start",
        };
      }),
    softDots: points.filter((point) => isSoftDate(input.softDates, point.date)),
    markers: (input.markers ?? [])
      .filter((marker) => isWithin(domain, marker.date))
      .map((marker) => {
        const position = x(marker.date);
        return {
          label: marker.label,
          x: position,
          align: position > middle ? "end" : "start",
        };
      }),
  };
}
