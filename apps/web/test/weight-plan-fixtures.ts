import type {
  CorridorPoint,
  WeightPlanResponse,
  WeightPlanStatus,
  WeightTrend,
} from "@lifeos/contracts";
import { addDays } from "../src/data";

export const PLAN = {
  startDate: "2026-06-01",
  startWeightKg: 101,
  targetDate: "2027-06-01",
  targetWeightKg: 80,
} as const;

const DAYS_PER_WEEK = 7;
const PLAN_WEEKS = 52;
const STEEPNESS = 1.5;

function corridorAt(elapsed: number): CorridorPoint & { date: string } {
  const span = PLAN.startWeightKg - PLAN.targetWeightKg;
  const fastKg =
    PLAN.targetWeightKg +
    (span * (Math.exp(-STEEPNESS * elapsed) - Math.exp(-STEEPNESS))) /
      (1 - Math.exp(-STEEPNESS));
  const slowKg =
    PLAN.startWeightKg -
    (span * (Math.exp(STEEPNESS * elapsed) - 1)) / (Math.exp(STEEPNESS) - 1);
  return {
    date: addDays(
      PLAN.startDate,
      Math.round(elapsed * PLAN_WEEKS) * DAYS_PER_WEEK,
    ),
    fastKg,
    slowKg,
    middleKg: (fastKg + slowKg) / 2,
  };
}

export const CORRIDOR_POINTS: CorridorPoint[] = Array.from(
  { length: PLAN_WEEKS + 1 },
  (_, week) => corridorAt(week / PLAN_WEEKS),
);

export function planStatus(
  overrides: Partial<WeightPlanStatus> = {},
): WeightPlanStatus {
  return {
    date: "2026-11-11",
    weightKg: 94.2,
    fastKg: 91.8,
    slowKg: 96.6,
    position: "inside",
    requiredKgPerWeek: -0.47,
    ...overrides,
  };
}

export const NO_TREND: WeightTrend = {
  position: null,
  kgPerWeek: null,
  projectedDate: null,
  daysFromTargetDate: null,
  points: [],
};

export function planTrend(overrides: Partial<WeightTrend> = {}): WeightTrend {
  return {
    position: "ahead",
    kgPerWeek: -0.85,
    projectedDate: "2027-04-27",
    daysFromTargetDate: -35,
    points: [
      { date: "2026-10-15", weightKg: 96.5 },
      { date: "2026-11-11", weightKg: 94.2 },
      { date: "2027-04-27", weightKg: 80 },
    ],
    ...overrides,
  };
}

export function weightPlan(
  overrides: Partial<WeightPlanResponse> = {},
): WeightPlanResponse {
  return {
    plan: { ...PLAN },
    headline: { code: "on_track", tone: "positive" },
    points: CORRIDOR_POINTS,
    status: planStatus(),
    journey: {
      startDate: "2026-05-20",
      startWeightKg: 102.4,
      latestDate: "2026-11-11",
      latestWeightKg: 94.2,
      targetWeightKg: PLAN.targetWeightKg,
      progress: (102.4 - 94.2) / (102.4 - 80),
    },
    corridorToday: { date: "2026-11-11", fastKg: 91.8, slowKg: 96.6 },
    trend: planTrend(),
    nextThreshold: {
      thresholdKg: 90,
      fromKg: 95,
      remainingKg: 4.2,
      progress: 0.16,
      estimatedDate: "2026-12-16",
    },
    ...overrides,
  };
}
