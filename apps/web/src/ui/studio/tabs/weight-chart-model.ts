import type { BandPoint, TimePoint } from "../../charts/chart-geometry";
import { splitAtCorridor } from "../../charts/corridor-segments";

export interface WeightChartDay {
  readonly key: string;
  readonly date: Date;
  readonly trend: number | null;
  readonly estimated: number | null;
  readonly title: string;
  readonly lines: readonly string[];
}

export interface WeightChartMark {
  readonly date: Date;
  readonly value: number;
  readonly label: string;
}

export interface WeightChartMilestone {
  readonly key: string;
  readonly date: Date;
  readonly value: number;
  readonly label: string;
  readonly title: string;
  readonly text: string;
}

export interface WeightChartTick {
  readonly date: Date;
  readonly label: string;
}

export interface WeightChartScale {
  readonly low: number;
  readonly high: number;
  readonly ticks: readonly { readonly value: number; readonly label: string }[];
}

export interface WeightChartInput {
  readonly days: readonly WeightChartDay[];
  readonly band: readonly BandPoint[];
  readonly target: { readonly value: number; readonly label: string } | null;
  readonly start: WeightChartMark | null;
  readonly today: Date;
  readonly projection: readonly TimePoint[];
  readonly arrival: WeightChartMark | null;
  readonly freshStart: { readonly date: Date; readonly label: string } | null;
  readonly milestones: readonly WeightChartMilestone[];
  readonly domain: { readonly from: Date; readonly to: Date };
  readonly scale: WeightChartScale;
  readonly ticks: readonly WeightChartTick[];
}

export interface WeightChartFrame {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly tickRoom: number;
  readonly badgeRoom: number;
  readonly latestRoom: number;
}

export interface TrendSegment {
  readonly key: string;
  readonly path: string;
  readonly over: boolean;
}

export interface PlacedMilestone extends WeightChartMilestone {
  readonly x: number;
  readonly y: number;
}

export interface WeightChartPlot {
  readonly plotLeft: number;
  readonly plotRight: number;
  readonly plotTop: number;
  readonly plotBottom: number;
  readonly trend: readonly TrendSegment[];
  readonly over: readonly TrendSegment[];
  readonly trendLength: number;
  readonly bandPath: string | null;
  readonly bandTopPath: string | null;
  readonly target: {
    readonly y: number;
    readonly label: string;
  } | null;
  readonly start: {
    readonly x: number;
    readonly y: number;
    readonly label: string;
  } | null;
  readonly todayX: number | null;
  readonly projectionPath: string | null;
  readonly arrival: {
    readonly x: number;
    readonly y: number;
    readonly label: string;
  } | null;
  readonly freshStart: { readonly x: number; readonly label: string } | null;
  readonly milestones: readonly PlacedMilestone[];
  readonly estimates: readonly {
    readonly key: string;
    readonly x: number;
    readonly y: number;
  }[];
  readonly yTicks: readonly { readonly y: number; readonly label: string }[];
  readonly xTicks: readonly {
    readonly key: string;
    readonly x: number;
    readonly label: string;
  }[];
}

const DECIMALS = 10;

const rounded = (value: number): number =>
  Math.round(value * DECIMALS) / DECIMALS;

const timeOf = (date: Date): number => date.getTime();

function pathThrough(
  points: readonly { readonly x: number; readonly y: number }[],
): string {
  return points
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"}${String(rounded(x))} ${String(rounded(y))}`,
    )
    .join(" ");
}

function lengthOf(
  points: readonly { readonly x: number; readonly y: number }[],
): number {
  return points.slice(1).reduce((total, point, index) => {
    const previous = points[index] ?? point;
    return total + Math.hypot(point.x - previous.x, point.y - previous.y);
  }, 0);
}

export function trendRunsOf(
  days: readonly WeightChartDay[],
): readonly (readonly TimePoint[])[] {
  const runs: TimePoint[][] = [];
  let current: TimePoint[] = [];
  for (const day of days) {
    if (day.trend === null) {
      if (current.length > 0) {
        runs.push(current);
      }
      current = [];
    } else {
      current.push({ date: day.date, value: day.trend });
    }
  }
  if (current.length > 0) {
    runs.push(current);
  }
  return runs;
}

export function keptApart<Item extends { readonly x: number }>(
  items: readonly Item[],
  gap: number,
): readonly Item[] {
  const kept: Item[] = [];
  for (const item of [...items].sort((left, right) => left.x - right.x)) {
    const last = kept.at(-1);
    if (last === undefined || item.x - last.x >= gap) {
      kept.push(item);
    }
  }
  return kept;
}

export function dayIndexAt(
  days: readonly WeightChartDay[],
  x: number,
  toTime: (x: number) => number,
): number | null {
  if (days.length === 0) {
    return null;
  }
  const time = toTime(x);
  let best = 0;
  let bestGap = Number.POSITIVE_INFINITY;
  let low = 0;
  let high = days.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const day = days[middle];
    if (day === undefined) {
      break;
    }
    const gap = Math.abs(timeOf(day.date) - time);
    if (gap < bestGap) {
      best = middle;
      bestGap = gap;
    }
    if (timeOf(day.date) < time) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return best;
}

export interface WeightChartScales {
  readonly x: (date: Date) => number;
  readonly y: (value: number) => number;
  readonly timeAt: (x: number) => number;
}

export function weightChartScalesOf(
  input: WeightChartInput,
  frame: WeightChartFrame,
): WeightChartScales {
  const from = timeOf(input.domain.from);
  const to = Math.max(from + 1, timeOf(input.domain.to));
  const left = frame.left;
  const right = Math.max(left + 1, frame.width - frame.right);
  const top = frame.top;
  const bottom = Math.max(top + 1, frame.height - frame.bottom);
  const span = Math.max(input.scale.high - input.scale.low, 1);
  return {
    x: (date) => left + ((timeOf(date) - from) / (to - from)) * (right - left),
    y: (value) => bottom - ((value - input.scale.low) / span) * (bottom - top),
    timeAt: (x) => from + ((x - left) / (right - left)) * (to - from),
  };
}

function inside(date: Date, input: WeightChartInput): boolean {
  return (
    timeOf(date) >= timeOf(input.domain.from) &&
    timeOf(date) <= timeOf(input.domain.to)
  );
}

function bandPathsOf(
  band: readonly BandPoint[],
  x: (date: Date) => number,
  y: (value: number) => number,
): { readonly area: string | null; readonly top: string | null } {
  if (band.length < 2) {
    return { area: null, top: null };
  }
  const sorted = [...band].sort(
    (left, right) => timeOf(left.date) - timeOf(right.date),
  );
  const upper = sorted.map((point) => ({ x: x(point.date), y: y(point.high) }));
  const lower = [...sorted]
    .reverse()
    .map((point) => ({ x: x(point.date), y: y(point.low) }));
  return {
    area: `${pathThrough([...upper, ...lower])} Z`,
    top: pathThrough(upper),
  };
}

export function weightChartPlotOf(
  input: WeightChartInput,
  frame: WeightChartFrame,
): WeightChartPlot {
  const { x, y } = weightChartScalesOf(input, frame);
  const plotLeft = frame.left;
  const plotRight = Math.max(plotLeft + 1, frame.width - frame.right);
  const plotTop = frame.top;
  const plotBottom = Math.max(plotTop + 1, frame.height - frame.bottom);
  const place = (point: TimePoint) => ({
    x: x(point.date),
    y: y(point.value),
  });
  const runs = trendRunsOf(input.days);
  const segments = runs.flatMap((run, runIndex) =>
    splitAtCorridor(run, input.band, ["above"]).map((segment, index) => ({
      key: `${String(runIndex)}-${String(index)}`,
      path: pathThrough(segment.points.map(place)),
      over: segment.outside,
    })),
  );
  const trend = runs.map((run, index) => ({
    key: String(index),
    path: pathThrough(run.map(place)),
    over: false,
  }));
  const bandPaths = bandPathsOf(input.band, x, y);
  const projection = input.projection.map(place);
  const latestRun = runs.at(-1);
  const latestPoint = latestRun?.at(-1);
  const latest = latestPoint === undefined ? null : place(latestPoint);
  const placedMilestones = keptApart(
    input.milestones
      .filter((milestone) => inside(milestone.date, input))
      .map((milestone) => ({
        ...milestone,
        x: x(milestone.date),
        y: y(milestone.value),
      }))
      .filter(
        (milestone) =>
          latest === null ||
          Math.hypot(milestone.x - latest.x, milestone.y - latest.y) >=
            frame.badgeRoom / 2 + frame.latestRoom,
      ),
    frame.badgeRoom,
  );
  const xTicks = keptApart(
    input.ticks
      .filter((tick) => inside(tick.date, input))
      .map((tick) => ({
        key: String(timeOf(tick.date)),
        x: x(tick.date),
        label: tick.label,
      }))
      .filter((tick) => tick.x >= plotLeft && tick.x <= plotRight),
    frame.tickRoom,
  );
  return {
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    trend,
    over: segments.filter((segment) => segment.over),
    trendLength: runs.reduce(
      (total, run) => total + lengthOf(run.map(place)),
      0,
    ),
    bandPath: bandPaths.area,
    bandTopPath: bandPaths.top,
    target:
      input.target === null
        ? null
        : { y: y(input.target.value), label: input.target.label },
    start:
      input.start === null || !inside(input.start.date, input)
        ? null
        : {
            x: x(input.start.date),
            y: y(input.start.value),
            label: input.start.label,
          },
    todayX: inside(input.today, input) ? x(input.today) : null,
    projectionPath: projection.length < 2 ? null : pathThrough(projection),
    arrival:
      input.arrival === null || !inside(input.arrival.date, input)
        ? null
        : {
            x: x(input.arrival.date),
            y: y(input.arrival.value),
            label: input.arrival.label,
          },
    freshStart:
      input.freshStart === null || !inside(input.freshStart.date, input)
        ? null
        : { x: x(input.freshStart.date), label: input.freshStart.label },
    milestones: placedMilestones,
    estimates: input.days.flatMap((day) =>
      day.estimated === null
        ? []
        : [{ key: day.key, x: x(day.date), y: y(day.estimated) }],
    ),
    yTicks: input.scale.ticks.map((tick) => ({
      y: y(tick.value),
      label: tick.label,
    })),
    xTicks,
  };
}
