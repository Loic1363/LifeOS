import {
  type WeightPlanResponse,
  type WeightsResponse,
  weightPlanResponseSchema,
  weightsResponseSchema,
} from "@lifeos/contracts";
import type { WeightPlanView } from "../../application/weight/get-weight-plan.js";
import { formatCalendarDate } from "../../domain/calendar/calendar-date.js";
import type { CorridorPoint } from "../../domain/weight/corridor.js";
import type { WeightForecast } from "../../domain/weight/forecast.js";
import type { WeightJourney } from "../../domain/weight/journey.js";
import {
  type LoggedWeight,
  isEstimated,
} from "../../domain/weight/logged-weight.js";
import type { NextThreshold } from "../../domain/weight/next-threshold.js";
import type { PlanStatus } from "../../domain/weight/plan-status.js";
import type { WeightPlan } from "../../domain/weight/weight-plan.js";
import {
  optionalQuantityValue,
  optionalWeightValue,
  quantityValue,
  weightValue,
} from "../precision/response-precision.js";

function weightFields(weight: LoggedWeight): unknown {
  return {
    date: formatCalendarDate(weight.date),
    weightKg: weightValue(weight.weightKg),
    estimated: isEstimated(weight),
  };
}

export function toWeightsResponse(
  weights: readonly LoggedWeight[],
): WeightsResponse {
  return weightsResponseSchema.parse({ weights: weights.map(weightFields) });
}

function planFields(plan: WeightPlan | null): unknown {
  return plan === null
    ? null
    : {
        startDate: formatCalendarDate(plan.startDate),
        startWeightKg: weightValue(plan.startWeightKg),
        targetDate: formatCalendarDate(plan.targetDate),
        targetWeightKg: weightValue(plan.targetWeightKg),
      };
}

function pointFields(point: CorridorPoint): unknown {
  return {
    date: formatCalendarDate(point.date),
    fastKg: weightValue(point.fastKg),
    slowKg: weightValue(point.slowKg),
    middleKg: weightValue(point.middleKg),
  };
}

function journeyFields(journey: WeightJourney): unknown {
  return {
    startDate:
      journey.start === null ? null : formatCalendarDate(journey.start.date),
    startWeightKg: optionalWeightValue(journey.start?.weightKg ?? null),
    latestDate:
      journey.latest === null ? null : formatCalendarDate(journey.latest.date),
    latestWeightKg: optionalWeightValue(journey.latest?.weightKg ?? null),
    targetWeightKg: optionalWeightValue(journey.targetWeightKg),
    progress: optionalQuantityValue(journey.progress),
  };
}

function statusFields(status: PlanStatus | null): unknown {
  return status === null
    ? null
    : {
        date: formatCalendarDate(status.date),
        weightKg: weightValue(status.weightKg),
        fastKg: weightValue(status.fastKg),
        slowKg: weightValue(status.slowKg),
        position: status.position,
        requiredKgPerWeek: optionalWeightValue(status.requiredKgPerWeek),
      };
}

function corridorTodayFields(point: CorridorPoint | null): unknown {
  return point === null
    ? null
    : {
        date: formatCalendarDate(point.date),
        fastKg: weightValue(point.fastKg),
        slowKg: weightValue(point.slowKg),
      };
}

function trendFields(forecast: WeightForecast): unknown {
  return {
    position: forecast.position,
    kgPerWeek: optionalWeightValue(forecast.kgPerWeek),
    projectedDate:
      forecast.projectedDate === null
        ? null
        : formatCalendarDate(forecast.projectedDate),
    daysFromTargetDate: forecast.daysFromTargetDate,
    points: forecast.points.map((point) => ({
      date: formatCalendarDate(point.date),
      weightKg: weightValue(point.weightKg),
    })),
  };
}

function nextThresholdFields(threshold: NextThreshold | null): unknown {
  return threshold === null
    ? null
    : {
        thresholdKg: weightValue(threshold.thresholdKg),
        fromKg: weightValue(threshold.fromKg),
        remainingKg: weightValue(threshold.remainingKg),
        progress: quantityValue(threshold.progress),
        estimatedDate:
          threshold.estimatedDate === null
            ? null
            : formatCalendarDate(threshold.estimatedDate),
      };
}

export function toWeightPlanResponse(view: WeightPlanView): WeightPlanResponse {
  return weightPlanResponseSchema.parse({
    plan: planFields(view.plan),
    headline: view.headline,
    points: view.points.map(pointFields),
    journey: journeyFields(view.journey),
    status: statusFields(view.status),
    corridorToday: corridorTodayFields(view.corridorToday),
    trend: trendFields(view.forecast),
    nextThreshold: nextThresholdFields(view.nextThreshold),
  });
}
