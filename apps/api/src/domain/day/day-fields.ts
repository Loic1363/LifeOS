import {
  type NumberBounds,
  validateOptionalBoundedNumber,
} from "../validation/bounded-number.js";
import { type Validated, invalidField, valid } from "../validation/issue.js";

export const WEIGHT_KG_MIN = 20;
export const WEIGHT_KG_MAX = 300;
export const WEIGHT_KG_DECIMALS = 2;
export const SCORE_MIN = 1;
export const SCORE_MAX = 5;
export const MEMO_MAX_LENGTH = 2000;

export const WEIGHT_KG_BOUNDS: NumberBounds = {
  name: "weightKg",
  minimum: WEIGHT_KG_MIN,
  maximum: WEIGHT_KG_MAX,
  decimals: WEIGHT_KG_DECIMALS,
};

export const SCORE_BOUNDS: NumberBounds = {
  name: "score",
  minimum: SCORE_MIN,
  maximum: SCORE_MAX,
  decimals: 0,
};

export function validateWeightKg(
  value: number | null,
  path: readonly string[],
): Validated<number | null> {
  return validateOptionalBoundedNumber(value, WEIGHT_KG_BOUNDS, path);
}

export function validateScore(
  value: number | null,
  path: readonly string[],
): Validated<number | null> {
  return validateOptionalBoundedNumber(
    value,
    { ...SCORE_BOUNDS, name: path.at(-1) ?? SCORE_BOUNDS.name },
    path,
  );
}

export function normalizeMemo(
  value: string | null,
  path: readonly string[],
): Validated<string | null> {
  if (value === null) {
    return valid(null);
  }
  const trimmed = value.trim();
  if (trimmed.length > MEMO_MAX_LENGTH) {
    return invalidField(
      path,
      `must be at most ${String(MEMO_MAX_LENGTH)} characters`,
    );
  }
  return valid(trimmed.length === 0 ? null : trimmed);
}
