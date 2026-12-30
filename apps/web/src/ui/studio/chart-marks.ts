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
  | "sleep-one"
  | "sleep-two"
  | "sleep-three"
  | "sleep-four"
  | "social-one"
  | "social-two"
  | "social-three"
  | "social-four"
  | "area-one"
  | "area-two"
  | "area-three"
  | "area-four"
  | "weigh-in"
  | "weigh-in-after-drinks"
  | "neutral"
  | "mini-lit"
  | "ink"
  | "late"
  | "asleep"
  | "goal-met"
  | "short-one"
  | "short-two"
  | "short-three"
  | "short-four"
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

const SLEEP_LEVELS = [
  "sleep-one",
  "sleep-two",
  "sleep-three",
  "sleep-four",
] as const satisfies readonly MatrixMark[];

export const SLEEP_SCALE: readonly MatrixMark[] = ["zero", ...SLEEP_LEVELS];

export type SleepLevel = 1 | 2 | 3 | 4;

const SLEEP_MARKS: Readonly<Record<SleepLevel, MatrixMark>> = {
  1: "sleep-one",
  2: "sleep-two",
  3: "sleep-three",
  4: "sleep-four",
};

export function sleepLevelMarkOf(level: SleepLevel): MatrixMark {
  return SLEEP_MARKS[level];
}

export type AreaLevel = 1 | 2 | 3 | 4;

const AREA_MARKS: Readonly<Record<AreaLevel, MatrixMark>> = {
  1: "area-one",
  2: "area-two",
  3: "area-three",
  4: "area-four",
};

export function areaMarkOf(level: AreaLevel): MatrixMark {
  return AREA_MARKS[level];
}

export type BarRole = "accent" | "neutral";

export function roleMarkOf(role: BarRole): MatrixMark {
  return role === "accent" ? areaMarkOf(2) : "neutral";
}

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
