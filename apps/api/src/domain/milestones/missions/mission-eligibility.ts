import { type CalendarDate, addDays } from "../../calendar/calendar-date.js";
import { activityDate } from "../../garmin/running-distance.js";
import { isRun } from "../../garmin/runs.js";
import { sightingsOf } from "../../learning/vocabulary.js";
import type { AchievementCategory } from "../achievements/achievement.js";
import type { LifeHistory } from "../life-history.js";
import { MISSION_CATEGORIES } from "./mission.js";
import { type DateWindow, isWithin } from "./mission-period.js";

export const ELIGIBILITY_DAYS = 30;

export function eligibilityWindow(periodStart: CalendarDate): DateWindow {
  return {
    from: addDays(periodStart, -ELIGIBILITY_DAYS),
    to: addDays(periodStart, -1),
  };
}

function isInUse(
  category: AchievementCategory,
  history: LifeHistory,
  window: DateWindow,
): boolean {
  const { goals } = history;
  const days = history.days.filter((day) => isWithin(day.date, window));
  switch (category) {
    case "running":
      return (
        history.summaries.some((summary) => isWithin(summary.date, window)) ||
        history.activities.some(
          (activity) =>
            isRun(activity.typeKey) && isWithin(activityDate(activity), window),
        )
      );
    case "sleep":
      return history.sleeps.some((sleep) => isWithin(sleep.date, window));
    case "weight":
      return (
        goals.targetWeightKg !== null ||
        days.some((day) => day.weightKg !== null)
      );
    case "gym":
      return (
        goals.weeklyGymSessions !== null ||
        history.workouts.some((workout) => isWithin(workout.day, window))
      );
    case "learning":
      return (
        goals.weeklyEnglishEpisodes !== null ||
        goals.weeklyPagesRead !== null ||
        goals.weeklyNewSenses !== null ||
        history.series.some((series) =>
          series.viewings.some((viewing) => isWithin(viewing.day, window)),
        ) ||
        history.books.some((book) =>
          book.marks.some((mark) => isWithin(mark.day, window)),
        ) ||
        history.words.some((word) =>
          sightingsOf(word).some((sighting) => isWithin(sighting.day, window)),
        )
      );
    case "social":
      return (
        goals.weeklyOutings !== null ||
        days.some((day) => day.outings.length > 0)
      );
    case "drinks":
      return (
        goals.weeklyDrinkLimit !== null ||
        goals.weeklyAlcoholFreeDays !== null ||
        days.some((day) => day.drinks.length > 0)
      );
    case "logging":
      return true;
    case "plans":
      return false;
  }
}

export function eligibleCategories(
  history: LifeHistory,
  periodStart: CalendarDate,
): readonly AchievementCategory[] {
  const window = eligibilityWindow(periodStart);
  return MISSION_CATEGORIES.filter((category) =>
    isInUse(category, history, window),
  );
}
