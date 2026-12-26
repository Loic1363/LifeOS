export interface LinePoint {
  readonly key: string;
  readonly title: string;
  readonly value: number | null;
  readonly average: number | null;
  readonly valueText: string;
  readonly label?: string | undefined;
}

export interface LineTick {
  readonly value: number;
  readonly label: string;
}

export interface LineScale {
  readonly low: number;
  readonly high: number;
  readonly ticks: readonly LineTick[];
}

export interface PlotPoint {
  readonly x: number;
  readonly y: number;
}

export interface LinePlot {
  readonly width: number;
  readonly height: number;
  readonly inset: number;
}

export function pointXOf(index: number, count: number, plot: LinePlot): number {
  const room = plot.width - 2 * plot.inset;
  return count <= 1
    ? plot.width / 2
    : plot.inset + (index * room) / (count - 1);
}

export function pointYOf(
  value: number,
  scale: LineScale,
  plot: LinePlot,
): number {
  const span = scale.high - scale.low;
  const share = span <= 0 ? 0.5 : (value - scale.low) / span;
  const clamped = Math.min(1, Math.max(0, share));
  return plot.height - clamped * plot.height;
}

export function plotPointsOf(
  values: readonly (number | null)[],
  scale: LineScale,
  plot: LinePlot,
): readonly (PlotPoint | null)[] {
  return values.map((value, index) =>
    value === null
      ? null
      : {
          x: pointXOf(index, values.length, plot),
          y: pointYOf(value, scale, plot),
        },
  );
}

const rounded = (value: number): string => String(Math.round(value * 10) / 10);

export function runsOf(
  points: readonly (PlotPoint | null)[],
): readonly (readonly PlotPoint[])[] {
  const runs: PlotPoint[][] = [];
  let current: PlotPoint[] = [];
  for (const point of points) {
    if (point === null) {
      if (current.length > 0) {
        runs.push(current);
      }
      current = [];
    } else {
      current.push(point);
    }
  }
  if (current.length > 0) {
    runs.push(current);
  }
  return runs;
}

export function linePathOf(points: readonly (PlotPoint | null)[]): string {
  return runsOf(points)
    .map((run) =>
      run
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"}${rounded(point.x)} ${rounded(point.y)}`,
        )
        .join(" "),
    )
    .join(" ");
}

export function areaPathOf(
  points: readonly (PlotPoint | null)[],
  baseline: number,
): string {
  return runsOf(points)
    .filter((run) => run.length > 1)
    .map((run) => {
      const first = run[0];
      const last = run.at(-1);
      if (first === undefined || last === undefined) {
        return "";
      }
      const top = run
        .map(
          (point, index) =>
            `${index === 0 ? "M" : "L"}${rounded(point.x)} ${rounded(point.y)}`,
        )
        .join(" ");
      return `${top} L${rounded(last.x)} ${rounded(baseline)} L${rounded(first.x)} ${rounded(baseline)} Z`;
    })
    .join(" ");
}

export function pathLengthOf(points: readonly (PlotPoint | null)[]): number {
  return runsOf(points).reduce(
    (total, run) =>
      total +
      run.reduce((length, point, index) => {
        const before = run[index - 1];
        return before === undefined
          ? length
          : length + Math.hypot(point.x - before.x, point.y - before.y);
      }, 0),
    0,
  );
}

export function paddedScaleOf(
  values: readonly number[],
  step: number,
  ticksOf: (value: number) => string,
  least?: number,
): LineScale {
  const present = values.filter((value) => Number.isFinite(value));
  const lowest = Math.min(...present, ...(least === undefined ? [] : [least]));
  const highest = Math.max(...present, ...(least === undefined ? [] : [least]));
  const low =
    present.length === 0
      ? 0
      : Math.max(0, Math.floor((lowest - step / 2) / step) * step);
  const high =
    present.length === 0
      ? step
      : Math.max(low + step, Math.ceil((highest + step / 2) / step) * step);
  const middle = Math.round((low + high) / 2 / step) * step;
  const ticks = [low, middle, high]
    .filter((value, index, all) => all.indexOf(value) === index)
    .map((value) => ({ value, label: ticksOf(value) }));
  return { low, high, ticks };
}
