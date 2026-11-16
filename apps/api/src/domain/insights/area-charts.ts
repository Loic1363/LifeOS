import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../garmin/garmin-records.js";
import type { Exercise } from "../gym/exercise.js";
import { datedSetsOf, volumeUnitOf } from "../gym/exercise-progress.js";
import type { Workout } from "../gym/workout.js";
import { chartInsight } from "./chart-insight.js";
import {
  ALCOHOLIC_DRINKS,
  ALCOHOL_ENERGY,
  ALCOHOL_FREE_DAYS,
  BODY_BATTERY,
  COFFEE,
  DEEP_SLEEP,
  RESTING_HEART_RATE,
  RUNNING_DISTANCE,
  SLEEP_DURATION,
  SLEEP_SCORE,
  STEPS,
  STRESS,
  WATER,
  gymVolumeMetric,
} from "./chart-metrics.js";
import {
  coffeeValues,
  waterValues,
  weeklyDrinkValues,
} from "./drinks-series.js";
import {
  bodyBatteryValues,
  deepSleepValues,
  restingHeartRateValues,
  runningDistanceValues,
  sleepDurationValues,
  sleepScoreValues,
  stepsValues,
  stressValues,
} from "./garmin-series.js";
import { gymVolumeValues } from "./gym-series.js";
import type { ChartSentence, InsightChart } from "./insight-charts.js";
import type { Metric } from "./metric.js";
import {
  type DatedValue,
  dailyHistory,
  seriesOf,
  weeklyHistory,
} from "./metric-series.js";
import type { MetricSeries } from "./most-notable-fact.js";
import { type WeightHistory, weightCandidates } from "./weight-series.js";

function candidate(
  metric: Metric,
  values: readonly DatedValue[],
  today: CalendarDate,
): MetricSeries {
  return { metric, series: seriesOf(metric, values, today) };
}

function sentence(
  chart: InsightChart,
  candidates: readonly MetricSeries[],
  today: CalendarDate,
  exerciseId: number | null = null,
): ChartSentence {
  return { chart, exerciseId, insight: chartInsight(candidates, today) };
}

export function bodyCharts(
  history: WeightHistory,
  today: CalendarDate,
): readonly ChartSentence[] {
  return [sentence("weight", weightCandidates(history, today), today)];
}

export function sleepCharts(
  sleeps: readonly GarminSleep[],
  today: CalendarDate,
): readonly ChartSentence[] {
  return [
    sentence(
      "sleepScore",
      [candidate(SLEEP_SCORE, sleepScoreValues(sleeps), today)],
      today,
    ),
    sentence(
      "sleepStages",
      [
        candidate(SLEEP_DURATION, sleepDurationValues(sleeps), today),
        candidate(DEEP_SLEEP, deepSleepValues(sleeps), today),
      ],
      today,
    ),
  ];
}

export function activityCharts(
  activities: readonly GarminActivity[],
  summaries: readonly GarminDailySummary[],
  today: CalendarDate,
): readonly ChartSentence[] {
  return [
    sentence(
      "runningDistance",
      [
        candidate(
          RUNNING_DISTANCE,
          runningDistanceValues(weeklyHistory(today), activities),
          today,
        ),
      ],
      today,
    ),
    sentence("steps", [candidate(STEPS, stepsValues(summaries), today)], today),
  ];
}

export function heartCharts(
  summaries: readonly GarminDailySummary[],
  today: CalendarDate,
): readonly ChartSentence[] {
  return [
    sentence(
      "restingHeartRate",
      [candidate(RESTING_HEART_RATE, restingHeartRateValues(summaries), today)],
      today,
    ),
    sentence(
      "stress",
      [candidate(STRESS, stressValues(summaries), today)],
      today,
    ),
    sentence(
      "bodyBattery",
      [candidate(BODY_BATTERY, bodyBatteryValues(summaries), today)],
      today,
    ),
  ];
}

function withinDailyHistory(
  days: readonly DayLog[],
  today: CalendarDate,
): readonly DayLog[] {
  const { from } = dailyHistory(today);
  return days.filter((day) => compareCalendarDates(day.date, from) >= 0);
}

export function drinksCharts(
  days: readonly DayLog[],
  today: CalendarDate,
): readonly ChartSentence[] {
  const weekly = weeklyDrinkValues(days, weeklyHistory(today));
  const recentDays = withinDailyHistory(days, today);
  return [
    sentence(
      "alcoholicDrinks",
      [candidate(ALCOHOLIC_DRINKS, weekly.drinks, today)],
      today,
    ),
    sentence(
      "alcoholFreeDays",
      [candidate(ALCOHOL_FREE_DAYS, weekly.alcoholFreeDays, today)],
      today,
    ),
    sentence(
      "alcoholEnergy",
      [candidate(ALCOHOL_ENERGY, weekly.energy, today)],
      today,
    ),
    sentence(
      "water",
      [candidate(WATER, waterValues(recentDays), today)],
      today,
    ),
    sentence(
      "coffee",
      [candidate(COFFEE, coffeeValues(recentDays), today)],
      today,
    ),
  ];
}

export function gymCharts(
  exercises: readonly Exercise[],
  workouts: readonly Workout[],
  today: CalendarDate,
): readonly ChartSentence[] {
  return exercises.flatMap((exercise) => {
    const sets = datedSetsOf(workouts, exercise.id);
    return sets.length === 0
      ? []
      : [
          sentence(
            "gymVolume",
            [
              candidate(
                gymVolumeMetric(volumeUnitOf(exercise)),
                gymVolumeValues(exercise, sets, today),
                today,
              ),
            ],
            today,
            exercise.id,
          ),
        ];
  });
}
