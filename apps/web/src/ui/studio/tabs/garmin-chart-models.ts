import type { MatrixMark } from "../chart-marks";

export interface StackLevel {
  readonly key: string;
  readonly mark: MatrixMark;
  readonly name: string;
}

export interface LevelStack {
  readonly key: string;
  readonly label: string;
  readonly title: string;
  readonly counts: readonly number[];
  readonly valueText: string;
  readonly progress: boolean;
}

export function stackSharesOf(
  counts: readonly number[],
  scaleTop: number,
): readonly number[] {
  return counts.map((count) =>
    scaleTop <= 0 ? 0 : Math.max(0, Math.min(count, scaleTop)) / scaleTop,
  );
}

export interface RangeColumn {
  readonly key: string;
  readonly title: string;
  readonly low: number | null;
  readonly high: number | null;
  readonly mark: MatrixMark;
  readonly valueText: string;
  readonly label?: string | undefined;
}

export interface RangeShares {
  readonly bottom: number;
  readonly size: number;
}

export function rangeSharesOf(
  low: number,
  high: number,
  scale: { readonly low: number; readonly high: number },
): RangeShares {
  const span = scale.high - scale.low;
  const shareOf = (value: number): number =>
    span <= 0
      ? 0
      : (Math.min(scale.high, Math.max(scale.low, value)) - scale.low) / span;
  const bottom = shareOf(Math.min(low, high));
  return { bottom, size: shareOf(Math.max(low, high)) - bottom };
}

export interface ListedRun {
  readonly key: string;
  readonly dateText: string;
  readonly share: number;
  readonly distanceText: string;
  readonly paceText: string;
  readonly heartRateText: string;
  readonly strong: boolean;
  readonly title: string;
}
