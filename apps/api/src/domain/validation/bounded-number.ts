import { type Validated, invalidField, valid } from "./issue.js";
import { hasAtMostDecimals } from "./number-step.js";

export interface NumberBounds {
  readonly name: string;
  readonly minimum: number;
  readonly maximum: number;
  readonly decimals: number;
}

function describe(bounds: NumberBounds): string {
  const step =
    bounds.decimals === 0
      ? "a whole number"
      : `a number with at most ${String(bounds.decimals)} decimals`;
  return `${bounds.name} must be ${step} between ${bounds.minimum.toFixed(bounds.decimals)} and ${bounds.maximum.toFixed(bounds.decimals)}`;
}

export function validateBoundedNumber(
  value: number,
  bounds: NumberBounds,
  path: readonly string[],
): Validated<number> {
  if (
    !Number.isFinite(value) ||
    value < bounds.minimum ||
    value > bounds.maximum ||
    !hasAtMostDecimals(value, bounds.decimals)
  ) {
    return invalidField(path, describe(bounds));
  }
  return valid(value);
}

export function validateOptionalBoundedNumber(
  value: number | null,
  bounds: NumberBounds,
  path: readonly string[],
): Validated<number | null> {
  if (value === null) {
    return valid(null);
  }
  return validateBoundedNumber(value, bounds, path);
}
