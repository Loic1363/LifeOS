export const DAILY_NOISE_KG = 0.4;
export const SCALE_STEPS_PER_KG = 10;

export function onScale(weightKg: number): number {
  return Math.round(weightKg * SCALE_STEPS_PER_KG) / SCALE_STEPS_PER_KG;
}
