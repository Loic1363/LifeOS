export const SPARKLINE_VIEW = 100;

const COORDINATE_DECIMALS = 3;
const MIDDLE = SPARKLINE_VIEW / 2;

export interface SparklineEnd {
  readonly xPercent: number;
  readonly yPercent: number;
}

export type SparklineModel =
  | { readonly drawn: false }
  | {
      readonly drawn: true;
      readonly line: string;
      readonly area: string;
      readonly end: SparklineEnd;
    };

function rounded(value: number): number {
  const scale = 10 ** COORDINATE_DECIMALS;
  return Math.round(value * scale) / scale;
}

function point(x: number, y: number): string {
  return `${String(rounded(x))} ${String(rounded(y))}`;
}

export function sparklineModel(values: readonly number[]): SparklineModel {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length < 2) {
    return { drawn: false };
  }
  const lowest = Math.min(...finite);
  const highest = Math.max(...finite);
  const range = highest - lowest;
  const step = SPARKLINE_VIEW / (finite.length - 1);
  const yOf = (value: number): number =>
    range === 0
      ? MIDDLE
      : SPARKLINE_VIEW - ((value - lowest) / range) * SPARKLINE_VIEW;
  const points = finite.map((value, index) => ({
    x: index * step,
    y: yOf(value),
  }));
  const line = points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${point(x, y)}`)
    .join(" ");
  const last = points.at(-1) ?? { x: SPARKLINE_VIEW, y: MIDDLE };
  return {
    drawn: true,
    line,
    area: `${line} L${point(SPARKLINE_VIEW, SPARKLINE_VIEW)} L${point(0, SPARKLINE_VIEW)} Z`,
    end: { xPercent: rounded(last.x), yPercent: rounded(last.y) },
  };
}
