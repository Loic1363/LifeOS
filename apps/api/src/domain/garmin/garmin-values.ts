export function finiteOrNull(value: number | null): number | null {
  return value !== null && Number.isFinite(value) ? value : null;
}

export function nonNegativeOrNull(value: number | null): number | null {
  const finite = finiteOrNull(value);
  return finite !== null && finite >= 0 ? finite : null;
}

export function wholeNonNegativeOrNull(value: number | null): number | null {
  const nonNegative = nonNegativeOrNull(value);
  return nonNegative === null ? null : Math.round(nonNegative);
}

export function wholeWithinOrNull(
  value: number | null,
  lowest: number,
  highest: number,
): number | null {
  const whole = wholeNonNegativeOrNull(value);
  return whole !== null && whole >= lowest && whole <= highest ? whole : null;
}
