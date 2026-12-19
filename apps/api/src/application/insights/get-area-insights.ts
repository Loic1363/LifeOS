import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  activityCharts,
  bodyCharts,
  drinksCharts,
  gymCharts,
  heartCharts,
  sleepCharts,
} from "../../domain/insights/area-charts.js";
import type {
  ChartSentence,
  InsightArea,
} from "../../domain/insights/insight-charts.js";
import {
  dailyHistory,
  weeklyHistorySpan,
} from "../../domain/insights/metric-series.js";
import type { Language } from "../../domain/language/language.js";
import { isEstimated } from "../../domain/weight/logged-weight.js";
import { weightPlanOf } from "../../domain/weight/weight-plan.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { DayLogRepository } from "../day-log/day-log-repository.js";
import type { GarminRecordRepository } from "../garmin/garmin-record-repository.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import type { GymRepository } from "../gym/gym-repository.js";

export interface AreaInsightsView {
  readonly area: InsightArea;
  readonly date: CalendarDate;
  readonly charts: readonly ChartSentence[];
}

export interface InsightRepositories {
  readonly dayLogs: DayLogRepository;
  readonly garminRecords: GarminRecordRepository;
  readonly goals: GoalsRepository;
  readonly gym: GymRepository;
}

export class GetAreaInsights {
  constructor(
    private readonly repositories: InsightRepositories,
    private readonly clock: Clock,
  ) {}

  private async body(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { dayLogs, goals } = this.repositories;
    const { from, to } = dailyHistory(today);
    const [weights, loadedGoals] = await Promise.all([
      dayLogs.listWeights(from, to),
      goals.load(),
    ]);
    return bodyCharts(
      {
        weights: weights.filter((weight) => !isEstimated(weight)),
        plan: weightPlanOf(loadedGoals),
        targetWeightKg: loadedGoals.targetWeightKg,
      },
      today,
      language,
    );
  }

  private async sleep(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { from, to } = dailyHistory(today);
    return sleepCharts(
      await this.repositories.garminRecords.findSleeps(from, to),
      today,
      language,
    );
  }

  private async activity(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { garminRecords } = this.repositories;
    const days = dailyHistory(today);
    const weeks = weeklyHistorySpan(today);
    const [activities, summaries] = await Promise.all([
      garminRecords.findActivities(weeks.from, weeks.to),
      garminRecords.findDailySummaries(days.from, days.to),
    ]);
    return activityCharts(activities, summaries, today, language);
  }

  private async heart(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { from, to } = dailyHistory(today);
    return heartCharts(
      await this.repositories.garminRecords.findDailySummaries(from, to),
      today,
      language,
    );
  }

  private async drinks(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { from, to } = weeklyHistorySpan(today);
    return drinksCharts(
      await this.repositories.dayLogs.findRange(from, to),
      today,
      language,
    );
  }

  private async gym(
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    const { gym } = this.repositories;
    const [exercises, workouts] = await Promise.all([
      gym.listExercises(),
      gym.findWorkoutsUntil(today),
    ]);
    return gymCharts(exercises, workouts, today, language);
  }

  private chartsOf(
    area: InsightArea,
    today: CalendarDate,
    language: Language,
  ): Promise<readonly ChartSentence[]> {
    switch (area) {
      case "body":
        return this.body(today, language);
      case "sleep":
        return this.sleep(today, language);
      case "activity":
        return this.activity(today, language);
      case "heart":
        return this.heart(today, language);
      case "drinks":
        return this.drinks(today, language);
      case "gym":
        return this.gym(today, language);
    }
  }

  async execute(
    area: InsightArea,
    language: Language,
    dateText?: string,
  ): Promise<AreaInsightsView> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    return { area, date, charts: await this.chartsOf(area, date, language) };
  }
}
