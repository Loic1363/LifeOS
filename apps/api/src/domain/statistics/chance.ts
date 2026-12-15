const COMPLEMENTARY_ERROR_COEFFICIENTS = [
  -1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807,
  -1.13520398, 1.48851587, -0.82215223, 0.17087277,
] as const;
const RANK_VARIANCE_FACTOR = 1.06;
const STRONGEST_MEASURED = 0.9999;

function complementaryError(value: number): number {
  const ratio = 1 / (1 + value / 2);
  const exponent = COMPLEMENTARY_ERROR_COEFFICIENTS.reduceRight(
    (total, coefficient) => coefficient + ratio * total,
    0,
  );
  return ratio * Math.exp(-value * value + exponent);
}

export function chanceOfCoefficient(
  coefficient: number,
  freedom: number,
): number {
  const strength = Math.min(STRONGEST_MEASURED, Math.abs(coefficient));
  const deviations =
    Math.atanh(strength) * Math.sqrt(freedom / RANK_VARIANCE_FACTOR);
  return Math.min(1, complementaryError(deviations / Math.SQRT2));
}

export function keptDiscoveries<Finding extends { readonly chance: number }>(
  findings: readonly Finding[],
  falseDiscoveryRate: number,
): readonly Finding[] {
  const ordered = [...findings].sort(
    (left, right) => left.chance - right.chance,
  );
  const last = ordered.findLastIndex(
    ({ chance }, index) =>
      chance <= (falseDiscoveryRate * (index + 1)) / ordered.length,
  );
  return ordered.slice(0, last + 1);
}
