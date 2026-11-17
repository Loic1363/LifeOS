export const TRAITS = [
  "sleep",
  "weight",
  "activity",
  "social",
  "gym",
  "learning",
] as const;

export type TraitKey = (typeof TRAITS)[number];

export const READING_KINDS = ["measured", "no_data", "no_target"] as const;

export type ReadingKind = (typeof READING_KINDS)[number];

export const WORST_STATE = 0;
export const MIDDLE_STATE = 1;
export const BEST_STATE = 2;

export const TRAIT_BEST_STATE: Readonly<Record<TraitKey, number>> = {
  sleep: BEST_STATE,
  weight: BEST_STATE,
  activity: BEST_STATE,
  social: BEST_STATE,
  gym: BEST_STATE,
  learning: 1,
};

export const TRAIT_STATE_WITHOUT_HISTORY: Readonly<Record<TraitKey, number>> = {
  sleep: MIDDLE_STATE,
  weight: MIDDLE_STATE,
  activity: MIDDLE_STATE,
  social: MIDDLE_STATE,
  gym: MIDDLE_STATE,
  learning: WORST_STATE,
};

export interface TraitReading {
  readonly kind: ReadingKind;
  readonly value: number | null;
  readonly lower: number | null;
  readonly upper: number | null;
}

export const NO_DATA: TraitReading = {
  kind: "no_data",
  value: null,
  lower: null,
  upper: null,
};

export const NO_TARGET: TraitReading = {
  kind: "no_target",
  value: null,
  lower: null,
  upper: null,
};

export function measured(
  value: number,
  lower: number,
  upper: number,
): TraitReading {
  return { kind: "measured", value, lower, upper };
}

export function stateReached(trait: TraitKey, reading: TraitReading): number {
  const { value, lower, upper } = reading;
  if (value === null || lower === null || upper === null) {
    return TRAIT_STATE_WITHOUT_HISTORY[trait];
  }
  const best = TRAIT_BEST_STATE[trait];
  if (value >= upper) {
    return best;
  }
  return value >= lower ? Math.min(MIDDLE_STATE, best) : WORST_STATE;
}

export function oneStepToward(current: number, reached: number): number {
  return current + Math.sign(reached - current);
}
