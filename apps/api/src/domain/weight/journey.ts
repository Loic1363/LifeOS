import type { LoggedWeight } from "./logged-weight.js";

export interface WeightJourney {
  readonly start: LoggedWeight | null;
  readonly latest: LoggedWeight | null;
  readonly targetWeightKg: number | null;
  readonly progress: number | null;
}

export function journeyProgress(
  startWeightKg: number | null,
  latestWeightKg: number | null,
  targetWeightKg: number | null,
): number | null {
  if (
    startWeightKg === null ||
    latestWeightKg === null ||
    targetWeightKg === null ||
    startWeightKg === targetWeightKg
  ) {
    return null;
  }
  return (startWeightKg - latestWeightKg) / (startWeightKg - targetWeightKg);
}

export function weightJourney(
  earliest: LoggedWeight | null,
  latest: LoggedWeight | null,
  targetWeightKg: number | null,
): WeightJourney {
  return {
    start: earliest,
    latest,
    targetWeightKg,
    progress: journeyProgress(
      earliest?.weightKg ?? null,
      latest?.weightKg ?? null,
      targetWeightKg,
    ),
  };
}
