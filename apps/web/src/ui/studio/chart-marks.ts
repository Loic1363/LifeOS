export type MatrixMark =
  | "drinks-one"
  | "drinks-two"
  | "drinks-three"
  | "drank"
  | "free"
  | "met"
  | "stretch"
  | "zero"
  | "amount-one"
  | "amount-two"
  | "amount-three"
  | "amount-four"
  | "energy-one"
  | "energy-two"
  | "energy-three"
  | "energy-four"
  | "missing";

export type DotMark = "dot-drink" | "dot-over" | "dot-empty";

const AMOUNT_LEVELS = [
  "amount-one",
  "amount-two",
  "amount-three",
  "amount-four",
] as const satisfies readonly MatrixMark[];

const ENERGY_LEVELS = [
  "energy-one",
  "energy-two",
  "energy-three",
  "energy-four",
] as const satisfies readonly MatrixMark[];

export const AMOUNT_SCALE: readonly MatrixMark[] = ["zero", ...AMOUNT_LEVELS];

export const ENERGY_SCALE: readonly MatrixMark[] = ["zero", ...ENERGY_LEVELS];

export function amountMarkOf(
  value: number,
  highest: number,
  scale: readonly MatrixMark[] = AMOUNT_SCALE,
): MatrixMark {
  if (value <= 0 || highest <= 0) {
    return "zero";
  }
  const levels = scale.length - 1;
  const level = Math.ceil((value / highest) * levels);
  return scale[Math.min(level, levels)] ?? "zero";
}

export function drinksMarkOf(drinks: number): MatrixMark {
  if (drinks <= 0) {
    return "free";
  }
  return drinks === 1
    ? "drinks-one"
    : drinks === 2
      ? "drinks-two"
      : "drinks-three";
}
