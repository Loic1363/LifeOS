import type { DemoDay, DemoTimeline } from "./demo-timeline.js";
import type { SeededRandom } from "./seeded-random.js";

export const DEMO_START_WEIGHT_KG = 111.5;
export const DEMO_TODAY_WEIGHT_KG = 101;
export const FAST_PHASE_LOSS_KG = 3.5;
export const DAILY_NOISE_KG = 0.4;
export const WEIGHED_DAYS_PER_WEEK = 5;
export const FINAL_APPROACH_DAYS = 7;
export const APPROACH_NOISE_MIN_KG = 0.05;
export const APPROACH_NOISE_MAX_KG = 0.35;

const SLOW_WAVE_KG = 0.5;
const SLOW_WAVE_HALF_PERIODS = 3;
const DAYS_PER_WEEK = 7;
const SCALE_STEPS_PER_KG = 10;

export function trendWeightKg(index: number, timeline: DemoTimeline): number {
  const fastPhaseStartWeightKg = DEMO_TODAY_WEIGHT_KG + FAST_PHASE_LOSS_KG;
  const fastStart = timeline.fastPhaseStartIndex;
  if (index >= fastStart) {
    const progress = (index - fastStart) / (timeline.lastIndex - fastStart);
    return fastPhaseStartWeightKg - FAST_PHASE_LOSS_KG * progress;
  }
  const progress = index / fastStart;
  const linear =
    DEMO_START_WEIGHT_KG -
    (DEMO_START_WEIGHT_KG - fastPhaseStartWeightKg) * progress;
  const wave =
    SLOW_WAVE_KG * Math.sin(Math.PI * SLOW_WAVE_HALF_PERIODS * progress);
  return linear + wave;
}

function onScale(weightKg: number): number {
  return Math.round(weightKg * SCALE_STEPS_PER_KG) / SCALE_STEPS_PER_KG;
}

export function isInFinalApproach(
  day: DemoDay,
  timeline: DemoTimeline,
): boolean {
  return day.index > timeline.lastIndex - FINAL_APPROACH_DAYS;
}

export function demoWeightKg(
  day: DemoDay,
  timeline: DemoTimeline,
  random: SeededRandom,
): number | null {
  if (day.isFirst) {
    return DEMO_START_WEIGHT_KG;
  }
  if (day.isLast) {
    return DEMO_TODAY_WEIGHT_KG;
  }
  if (isInFinalApproach(day, timeline)) {
    const aboveTrend = random.between(
      APPROACH_NOISE_MIN_KG,
      APPROACH_NOISE_MAX_KG,
    );
    return onScale(trendWeightKg(day.index, timeline) + aboveTrend);
  }
  if (!random.chance(WEIGHED_DAYS_PER_WEEK / DAYS_PER_WEEK)) {
    return null;
  }
  const noise = random.between(-DAILY_NOISE_KG, DAILY_NOISE_KG);
  return onScale(trendWeightKg(day.index, timeline) + noise);
}
