const STEP_TOLERANCE = 1e-6;

export function hasAtMostDecimals(value: number, decimals: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }
  const scaled = value * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < STEP_TOLERANCE;
}
