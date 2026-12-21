import { studioTabsSizesPx } from "../../../style";

const TOLERANCE = 1e-6;

export function squareStepOf(
  highest: number,
  steps: readonly number[],
  most: number,
): number {
  const fitting = steps.find((step) => highest / step <= most + TOLERANCE);
  return fitting ?? steps.at(-1) ?? 1;
}

export function squaresFor(value: number, step: number): number {
  return Math.max(0, Math.ceil(value / step - TOLERANCE));
}

export function filledSharesOf(
  value: number,
  step: number,
  squares: number,
): readonly number[] {
  return Array.from({ length: squares }, (_, index) => {
    const share = Math.min(1, Math.max(0, value / step - index));
    return share < TOLERANCE ? 0 : share > 1 - TOLERANCE ? 1 : share;
  });
}

export function squarePitchOf(rows: number, slot: number): number {
  return Math.max(
    studioTabsSizesPx.squareGapLeast + 1,
    Math.floor(
      Math.min(
        studioTabsSizesPx.dotPitch,
        studioTabsSizesPx.dots / Math.max(1, rows),
        slot,
      ),
    ),
  );
}
