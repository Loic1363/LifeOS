export type MatrixMark =
  | "drinks-one"
  | "drinks-two"
  | "drinks-three"
  | "drank"
  | "free"
  | "stretch"
  | "zero"
  | "amount-one"
  | "amount-two"
  | "amount-three"
  | "amount-four"
  | "missing";

export type DotMark = "dot-drink" | "dot-over" | "dot-empty";

const AMOUNT_LEVELS = [
  "amount-one",
  "amount-two",
  "amount-three",
  "amount-four",
] as const satisfies readonly MatrixMark[];

export const AMOUNT_SCALE: readonly MatrixMark[] = ["zero", ...AMOUNT_LEVELS];

export function amountMarkOf(value: number, highest: number): MatrixMark {
  if (value <= 0 || highest <= 0) {
    return "zero";
  }
  const level = Math.ceil((value / highest) * AMOUNT_LEVELS.length);
  return AMOUNT_LEVELS[Math.min(level, AMOUNT_LEVELS.length) - 1] ?? "zero";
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
