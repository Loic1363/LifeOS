import {
  type GoalsResponse,
  type WeekProgressResponse,
  type WeekRangeResponse,
  goalsSchema,
  weekProgressResponseSchema,
  weekRangeResponseSchema,
} from "@lifeos/contracts";
import {
  type CalendarDate,
  formatCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { formatIsoWeek } from "../../domain/calendar/iso-week.js";
import { formatMinuteOfDay } from "../../domain/calendar/time-of-day.js";
import type { Goals, GoalsDraft } from "../../domain/goals/goals.js";
import type {
  WeekChanges,
  WeekComparison,
  WeekFigures,
  WeeklyAlcoholProgress,
  WeeklyDrinksEnergy,
  WeeklyProgress,
  WeeklyWeightProgress,
} from "../../domain/goals/weekly-progress.js";
import {
  optionalQuantityValue,
  optionalWeightValue,
  quantityValue,
} from "../precision/response-precision.js";

function optionalDateText(date: CalendarDate | null): string | null {
  return date === null ? null : formatCalendarDate(date);
}

export function toGoalsDraft(response: GoalsResponse): GoalsDraft {
  return {
    weeklyDrinkLimit: response.weeklyDrinkLimit,
    weeklyAlcoholFreeDays: response.weeklyAlcoholFreeDays,
    weeklyRunningKm: response.weeklyRunningKm,
    weeklyEnglishEpisodes: response.weeklyEnglishEpisodes,
    weeklyEnglishHours: response.weeklyEnglishHours,
    weeklyPagesRead: response.weeklyPagesRead,
    weeklyNewSenses: response.weeklyNewSenses,
    weeklyOutings: response.weeklyOutings,
    weeklyGymSessions: response.weeklyGymSessions,
    nightlySleepMinutes: response.nightlySleepMinutes,
    bedtime: response.bedtime,
    planStartDate: response.planStartDate,
    planStartWeightKg: response.planStartWeightKg,
    targetWeightKg: response.targetWeightKg,
    targetWeightDate: response.targetWeightDate,
    weeklyWeightChangeKg: response.weeklyWeightChangeKg,
  };
}

export function toGoalsResponse(goals: Goals): GoalsResponse {
  return goalsSchema.parse({
    weeklyDrinkLimit: goals.weeklyDrinkLimit,
    weeklyAlcoholFreeDays: goals.weeklyAlcoholFreeDays,
    weeklyRunningKm: goals.weeklyRunningKm,
    weeklyEnglishEpisodes: goals.weeklyEnglishEpisodes,
    weeklyEnglishHours: goals.weeklyEnglishHours,
    weeklyPagesRead: goals.weeklyPagesRead,
    weeklyNewSenses: goals.weeklyNewSenses,
    weeklyOutings: goals.weeklyOutings,
    weeklyGymSessions: goals.weeklyGymSessions,
    nightlySleepMinutes: goals.nightlySleepMinutes,
    bedtime:
      goals.bedtimeMinute === null
        ? null
        : formatMinuteOfDay(goals.bedtimeMinute),
    planStartDate: optionalDateText(goals.planStartDate),
    planStartWeightKg: goals.planStartWeightKg,
    targetWeightKg: goals.targetWeightKg,
    targetWeightDate: optionalDateText(goals.targetWeightDate),
    weeklyWeightChangeKg: goals.weeklyWeightChangeKg,
  });
}

function figureFields(figures: WeekFigures): WeekFigures {
  return {
    drinks: figures.drinks,
    beerMl: figures.beerMl,
    alcoholFreeDays: figures.alcoholFreeDays,
    alcoholUnits: quantityValue(figures.alcoholUnits),
    alcoholicKcal: quantityValue(figures.alcoholicKcal),
    drinksKcal: quantityValue(figures.drinksKcal),
    weightChangeKg: optionalWeightValue(figures.weightChangeKg),
    loggedDays: figures.loggedDays,
  };
}

function changeFields(changes: WeekChanges): WeekChanges {
  return {
    drinks: changes.drinks,
    alcoholUnits: quantityValue(changes.alcoholUnits),
    alcoholUnitsFraction: optionalQuantityValue(changes.alcoholUnitsFraction),
    alcoholicKcal: quantityValue(changes.alcoholicKcal),
    drinksKcal: quantityValue(changes.drinksKcal),
    weightChangeKg: optionalWeightValue(changes.weightChangeKg),
    loggedDays: changes.loggedDays,
  };
}

function alcoholFields(alcohol: WeeklyAlcoholProgress): WeeklyAlcoholProgress {
  return { ...alcohol, unitsUsed: quantityValue(alcohol.unitsUsed) };
}

function weightFields(weight: WeeklyWeightProgress): WeeklyWeightProgress {
  return {
    startWeightKg: optionalWeightValue(weight.startWeightKg),
    endWeightKg: optionalWeightValue(weight.endWeightKg),
    changeKg: optionalWeightValue(weight.changeKg),
    targetChangeKg: optionalWeightValue(weight.targetChangeKg),
    differenceKg: optionalWeightValue(weight.differenceKg),
  };
}

function energyFields(energy: WeeklyDrinksEnergy): WeeklyDrinksEnergy {
  return {
    kcal: quantityValue(energy.kcal),
    bodyWeightKg: quantityValue(energy.bodyWeightKg),
    alcoholicKcal: quantityValue(energy.alcoholicKcal),
    alcoholicBodyWeightKg: quantityValue(energy.alcoholicBodyWeightKg),
    sugaryKcal: quantityValue(energy.sugaryKcal),
  };
}

function comparisonFields(comparison: WeekComparison): unknown {
  return {
    from: formatCalendarDate(comparison.from),
    to: formatCalendarDate(comparison.to),
    days: comparison.days,
    complete: comparison.complete,
    current: figureFields(comparison.current),
    previous: {
      isoWeek: formatIsoWeek(comparison.previousWeek),
      from: formatCalendarDate(comparison.previousFrom),
      to: formatCalendarDate(comparison.previousTo),
      ...figureFields(comparison.previous),
    },
    changes: changeFields(comparison.changes),
  };
}

function weekProgressFields(progress: WeeklyProgress): unknown {
  return {
    isoWeek: formatIsoWeek(progress.week),
    from: formatCalendarDate(progress.from),
    to: formatCalendarDate(progress.to),
    loggedDays: progress.loggedDays,
    alcohol: alcoholFields(progress.alcohol),
    weight: weightFields(progress.weight),
    drinksEnergy: energyFields(progress.drinksEnergy),
    comparison: comparisonFields(progress.comparison),
  };
}

export function toWeekProgressResponse(
  progress: WeeklyProgress,
): WeekProgressResponse {
  return weekProgressResponseSchema.parse(weekProgressFields(progress));
}

export function toWeekRangeResponse(
  weeks: readonly WeeklyProgress[],
): WeekRangeResponse {
  return weekRangeResponseSchema.parse({
    weeks: weeks.map(weekProgressFields),
  });
}
