import type { DemoData } from "../../../src/application/demo/generate-demo-data.ts";
import { DEMO_PROFILE } from "../../../src/application/demo/demo-profile.ts";
import {
  type CalendarDate,
  addDays,
  formatCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import {
  type GoalsDraft,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_HOURS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
} from "../../../src/domain/goals/goals.ts";
import { generatePreviewCalendar } from "./preview-calendar.ts";
import { START_WEIGHT_KG, generatePreviewDays } from "./preview-days.ts";
import { generatePreviewGarmin } from "./preview-garmin.ts";
import { generatePreviewGym } from "./preview-gym.ts";
import {
  generatePreviewLearning,
  generatePreviewVocabulary,
} from "./preview-learning.ts";
import { firstPreviewDay } from "./preview-period.ts";
import { generatePreviewPlans } from "./preview-plans.ts";

export const PREVIEW_TARGET_WEIGHT_KG = 92;
export const PREVIEW_WEEKLY_WEIGHT_CHANGE_KG = -0.3;
export const PREVIEW_WEEKLY_RUNNING_KM = 18;
export const PREVIEW_WEEKLY_EPISODES = 3;
export const PREVIEW_WEEKLY_PAGES = 70;
export const PREVIEW_WEEKLY_GYM_SESSIONS = 3;
export const PREVIEW_NIGHTLY_SLEEP_MINUTES = 480;
export const PREVIEW_BEDTIME = "23:30";

const DAYS_TO_TARGET = 365;

export function previewGoals(today: CalendarDate): GoalsDraft {
  const planStart = firstPreviewDay(today);
  return {
    weeklyDrinkLimit: WEEKLY_DRINK_LIMIT_DEFAULT,
    weeklyAlcoholFreeDays: WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
    weeklyRunningKm: PREVIEW_WEEKLY_RUNNING_KM,
    weeklyEnglishEpisodes: PREVIEW_WEEKLY_EPISODES,
    weeklyEnglishHours: WEEKLY_ENGLISH_HOURS_DEFAULT,
    weeklyPagesRead: PREVIEW_WEEKLY_PAGES,
    weeklyNewSenses: WEEKLY_NEW_SENSES_DEFAULT,
    weeklyOutings: WEEKLY_OUTINGS_DEFAULT,
    weeklyGymSessions: PREVIEW_WEEKLY_GYM_SESSIONS,
    nightlySleepMinutes: PREVIEW_NIGHTLY_SLEEP_MINUTES,
    bedtime: PREVIEW_BEDTIME,
    planStartDate: formatCalendarDate(planStart),
    planStartWeightKg: START_WEIGHT_KG,
    targetWeightKg: PREVIEW_TARGET_WEIGHT_KG,
    targetWeightDate: formatCalendarDate(addDays(planStart, DAYS_TO_TARGET)),
    weeklyWeightChangeKg: PREVIEW_WEEKLY_WEIGHT_CHANGE_KG,
  };
}

export function generatePreviewData(today: CalendarDate): DemoData {
  const days = generatePreviewDays(today);
  const learning = generatePreviewLearning(today);
  return {
    today,
    days,
    goals: previewGoals(today),
    garmin: generatePreviewGarmin(today, days),
    calendar: generatePreviewCalendar(today),
    learning,
    vocabulary: generatePreviewVocabulary(learning),
    gym: generatePreviewGym(today),
    plans: generatePreviewPlans(today),
    profile: DEMO_PROFILE,
  };
}
