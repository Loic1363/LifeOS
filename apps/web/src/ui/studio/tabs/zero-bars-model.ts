import type { BarRole } from "../chart-marks";

export interface ZeroBar {
  readonly key: string;
  readonly title: string;
  readonly label: string;
  readonly value: number | null;
  readonly valueLabel: string;
  readonly valueText: string;
  readonly role: BarRole;
  readonly current?: boolean | undefined;
}

export interface ZeroBarShape {
  readonly top: number;
  readonly height: number;
  readonly below: boolean;
}

export interface ZeroBarsLayout {
  readonly zero: number;
  readonly shapes: readonly (ZeroBarShape | null)[];
}

const HALF = 0.5;

export function zeroBarsLayoutOf(
  values: readonly (number | null)[],
  plotHeight: number,
  leastHeight: number,
): ZeroBarsLayout {
  const present = values.filter((value): value is number => value !== null);
  const up = Math.max(0, ...present);
  const down = Math.max(0, ...present.map((value) => -value));
  const total = up + down;
  const zero = total === 0 ? plotHeight * HALF : (plotHeight * up) / total;
  return {
    zero,
    shapes: values.map((value) => {
      if (value === null) {
        return null;
      }
      const height = Math.max(
        leastHeight,
        total === 0 ? 0 : (Math.abs(value) / total) * plotHeight,
      );
      const below = value < 0;
      return {
        top: below ? zero : Math.max(0, zero - height),
        height,
        below,
      };
    }),
  };
}
