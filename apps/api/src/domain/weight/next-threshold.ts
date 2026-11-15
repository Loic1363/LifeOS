import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { roundTo } from "../numbers/rounding.js";
import { type WeightTrend, projectedDateOf } from "./trend.js";

export const FIRST_THRESHOLD_KG = 100;
export const THRESHOLD_STEP_KG = 5;
export const LAST_THRESHOLD_WITHOUT_TARGET_KG = 80;

const NOISE_DECIMALS = 6;

export interface NextThreshold {
  readonly thresholdKg: number;
  readonly fromKg: number;
  readonly remainingKg: number;
  readonly progress: number;
  readonly estimatedDate: CalendarDate | null;
}

export interface ThresholdSources {
  readonly startWeightKg: number | null;
  readonly latestWeightKg: number | null;
  readonly targetWeightKg: number | null;
  readonly trend: WeightTrend | null;
  readonly today: CalendarDate;
}

export function weightThresholds(
  targetWeightKg: number | null,
): readonly number[] {
  const lowest = targetWeightKg ?? LAST_THRESHOLD_WITHOUT_TARGET_KG;
  const steps: number[] = [];
  for (
    let threshold = FIRST_THRESHOLD_KG;
    threshold > lowest;
    threshold -= THRESHOLD_STEP_KG
  ) {
    steps.push(threshold);
  }
  return [...steps, lowest];
}

function segmentStartKg(
  thresholdKg: number,
  previousThresholdKg: number | undefined,
  startWeightKg: number | null,
  latestWeightKg: number,
): number {
  const candidates = [
    ...(previousThresholdKg === undefined ? [] : [previousThresholdKg]),
    ...(startWeightKg !== null && startWeightKg > thresholdKg
      ? [startWeightKg]
      : []),
  ];
  return candidates.length === 0 ? latestWeightKg : Math.min(...candidates);
}

function progressBetween(
  fromKg: number,
  latestWeightKg: number,
  thresholdKg: number,
): number {
  const share = (fromKg - latestWeightKg) / (fromKg - thresholdKg);
  return Math.min(1, Math.max(0, roundTo(share, NOISE_DECIMALS)));
}

function estimatedDateOf(
  trend: WeightTrend | null,
  thresholdKg: number,
  today: CalendarDate,
): CalendarDate | null {
  if (trend === null) {
    return null;
  }
  const date = projectedDateOf(trend, thresholdKg);
  return date !== null && compareCalendarDates(date, today) > 0 ? date : null;
}

export function isThresholdReached(
  thresholdKg: number,
  latestWeightKg: number,
  targetWeightKg: number | null,
): boolean {
  return thresholdKg === targetWeightKg
    ? latestWeightKg <= thresholdKg
    : latestWeightKg < thresholdKg;
}

export function nextThreshold(sources: ThresholdSources): NextThreshold | null {
  const { latestWeightKg } = sources;
  if (latestWeightKg === null) {
    return null;
  }
  const thresholds = weightThresholds(sources.targetWeightKg);
  const index = thresholds.findIndex(
    (threshold) =>
      !isThresholdReached(threshold, latestWeightKg, sources.targetWeightKg),
  );
  const thresholdKg = thresholds[index];
  if (thresholdKg === undefined) {
    return null;
  }
  const fromKg = segmentStartKg(
    thresholdKg,
    thresholds[index - 1],
    sources.startWeightKg,
    latestWeightKg,
  );
  return {
    thresholdKg,
    fromKg,
    remainingKg: roundTo(latestWeightKg - thresholdKg, NOISE_DECIMALS),
    progress: progressBetween(fromKg, latestWeightKg, thresholdKg),
    estimatedDate: estimatedDateOf(sources.trend, thresholdKg, sources.today),
  };
}
