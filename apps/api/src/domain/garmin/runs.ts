import { roundTo } from "../numbers/rounding.js";

export const RUN_TYPE_KEYS: readonly string[] = ["running", "trail_running"];

const METRES_PER_KILOMETRE = 1000;
const PACE_DECIMALS = 2;

export function isRun(typeKey: string): boolean {
  return RUN_TYPE_KEYS.includes(typeKey);
}

export function paceSecondsPerKm(
  averageSpeedMps: number | null,
): number | null {
  if (averageSpeedMps === null || !(averageSpeedMps > 0)) {
    return null;
  }
  return roundTo(METRES_PER_KILOMETRE / averageSpeedMps, PACE_DECIMALS);
}
