import {
  type CorridorPoint,
  corridorOn,
  corridorPoints,
} from "../../domain/weight/corridor.js";
import {
  type WeightForecast,
  weightForecast,
} from "../../domain/weight/forecast.js";
import {
  type WeightJourney,
  weightJourney,
} from "../../domain/weight/journey.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import {
  type NextThreshold,
  nextThreshold,
} from "../../domain/weight/next-threshold.js";
import {
  type PlanHeadline,
  planHeadlineOf,
} from "../../domain/weight/plan-headline.js";
import {
  type PlanStatus,
  planStatus,
} from "../../domain/weight/plan-status.js";
import { trendWindowEndingOn, weightTrend } from "../../domain/weight/trend.js";
import {
  type WeightPlan,
  weightPlanOf,
} from "../../domain/weight/weight-plan.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GoalsRepository } from "../goals/goals-repository.js";

export interface WeightPlanView {
  readonly plan: WeightPlan | null;
  readonly headline: PlanHeadline | null;
  readonly points: readonly CorridorPoint[];
  readonly journey: WeightJourney;
  readonly status: PlanStatus | null;
  readonly corridorToday: CorridorPoint | null;
  readonly forecast: WeightForecast;
  readonly nextThreshold: NextThreshold | null;
}

export class GetWeightPlan {
  constructor(
    private readonly dayLogs: DayLogRepository,
    private readonly goals: GoalsRepository,
    private readonly clock: Clock,
  ) {}

  private async recentWeights(
    latest: LoggedWeight | null,
  ): Promise<readonly LoggedWeight[]> {
    if (latest === null) {
      return [];
    }
    const window = trendWindowEndingOn(latest.date);
    return this.dayLogs.listWeights(window.from, window.to);
  }

  async execute(): Promise<WeightPlanView> {
    const [goals, earliest, latest, lastWeighIn] = await Promise.all([
      this.goals.load(),
      this.dayLogs.findFirstWeight(),
      this.dayLogs.findLastWeight(),
      this.dayLogs.findLastRealWeight(),
    ]);
    const plan = weightPlanOf(goals);
    const now = today(this.clock);
    const recentWeights = await this.recentWeights(latest);
    const status = planStatus(plan, latest, now);
    const forecast = weightForecast(recentWeights, plan, goals.targetWeightKg);
    return {
      plan,
      headline: planHeadlineOf(
        plan,
        status?.position ?? null,
        forecast.position,
      ),
      points: plan === null ? [] : corridorPoints(plan),
      journey: weightJourney(earliest, lastWeighIn, goals.targetWeightKg),
      status,
      corridorToday: plan === null ? null : corridorOn(plan, now),
      forecast,
      nextThreshold: nextThreshold({
        startWeightKg: earliest?.weightKg ?? null,
        latestWeightKg: latest?.weightKg ?? null,
        targetWeightKg: goals.targetWeightKg,
        trend: weightTrend(recentWeights),
        today: now,
      }),
    };
  }
}
