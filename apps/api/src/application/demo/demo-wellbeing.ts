import { SCORE_MAX, SCORE_MIN } from "../../domain/day/day-fields.js";
import type { SeededRandom } from "../../domain/numbers/seeded-random.js";

export const SCORED_DAY_CHANCE = 0.9;
export const HEAVY_EVENING_UNITS = 4;

const BASE_SCORE_MIN = 2.6;
const BASE_SCORE_MAX = 4.4;
const EVENING_OUT_MOOD_LIFT = 0.6;
const HANGOVER_ENERGY_DROP = 1.2;

export interface DemoScores {
  readonly mood: number | null;
  readonly energy: number | null;
}

export interface WellbeingContext {
  readonly wentOut: boolean;
  readonly afterHeavyEvening: boolean;
}

function score(value: number): number {
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, Math.round(value)));
}

export function demoScores(
  context: WellbeingContext,
  random: SeededRandom,
): DemoScores {
  if (!random.chance(SCORED_DAY_CHANCE)) {
    return { mood: null, energy: null };
  }
  const moodLift = context.wentOut ? EVENING_OUT_MOOD_LIFT : 0;
  const energyDrop = context.afterHeavyEvening ? HANGOVER_ENERGY_DROP : 0;
  return {
    mood: score(random.between(BASE_SCORE_MIN, BASE_SCORE_MAX) + moodLift),
    energy: score(random.between(BASE_SCORE_MIN, BASE_SCORE_MAX) - energyDrop),
  };
}
