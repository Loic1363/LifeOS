import type {
  CalendarDateText,
  ScoreHistoryResponse,
  ScoreResponse,
} from "@lifeos/contracts";
import { addDays, isoWeekOf } from "../src/data";

const DAYS_PER_WEEK = 7;
const HEALTH_SHARE = 0.5;
const SOCIAL_SHARE = 0.3;

export const SCORE: ScoreResponse = {
  date: "2026-11-13",
  windowFrom: "2026-10-15",
  total: 520,
  maximum: 1000,
  change: 38,
  changeSince: "2026-10-14",
  level: { current: 5, earlier: 4, next: { level: 6, points: 80 } },
  pillars: [
    {
      key: "health",
      change: 20,
      points: 236,
      maximum: 400,
      state: "tracked",
      criteria: [
        {
          key: "sleep",
          points: 54,
          maximum: 70,
          inputs: { nights: 30, averageScore: 78.3 },
        },
        {
          key: "alcohol",
          points: 47,
          maximum: 70,
          inputs: {
            weeks: 5,
            daysElapsed: 33,
            alcoholFreeDays: 18,
            alcoholFreeDaysPerWeek: 3.818182,
            alcoholFreeDaysTarget: 5,
            weeklyDrinkLimit: 7,
            weeksWithinLimit: 4,
            comparedWeeks: 5,
            weeksNotAbovePrevious: 3,
          },
        },
        {
          key: "running",
          points: 26,
          maximum: 65,
          inputs: {
            distanceKm: 34.3,
            runs: 6,
            weeklyGoalKm: 20,
            targetKm: 85.714286,
          },
        },
        {
          key: "weight",
          points: 33,
          maximum: 65,
          inputs: {
            headline: "slowing_down",
            weightKg: 101,
            weightDate: "2026-11-13",
          },
        },
        {
          key: "gym",
          points: 38,
          maximum: 65,
          inputs: {
            count: 8,
            weeklyTarget: 3,
            cappedCount: 7.571429,
            windowTarget: 12.857143,
          },
        },
        {
          key: "homeUpkeep",
          points: 38,
          maximum: 65,
          inputs: { done: 13, declined: 4, missed: 9, tracked: true },
        },
      ],
    },
    {
      key: "learning",
      change: 12,
      points: 84,
      maximum: 300,
      state: "tracked",
      criteria: [
        {
          key: "englishEpisodes",
          points: 48,
          maximum: 120,
          inputs: {
            count: 9,
            weeklyTarget: 5,
            cappedCount: 8.571429,
            windowTarget: 21.428571,
          },
        },
        {
          key: "reading",
          points: 24,
          maximum: 120,
          inputs: {
            count: 86,
            weeklyTarget: 100,
            cappedCount: 86,
            windowTarget: 428.571429,
          },
        },
        {
          key: "vocabulary",
          points: 12,
          maximum: 60,
          inputs: {
            count: 26,
            weeklyTarget: 30,
            cappedCount: 26,
            windowTarget: 128.571429,
          },
        },
      ],
    },
    {
      key: "social",
      change: 6,
      points: 200,
      maximum: 300,
      state: "tracked",
      criteria: [
        {
          key: "outings",
          points: 200,
          maximum: 300,
          inputs: {
            count: 6,
            weeklyTarget: 2,
            cappedCount: 5.714286,
            windowTarget: 8.571429,
          },
        },
      ],
    },
  ],
};

export const EMPTY_SCORE: ScoreResponse = {
  date: "2026-11-13",
  windowFrom: "2026-10-15",
  total: 0,
  maximum: 1000,
  change: 0,
  changeSince: "2026-10-14",
  level: { current: 0, earlier: 0, next: { level: 1, points: 100 } },
  pillars: [
    {
      key: "health",
      change: 0,
      points: 0,
      maximum: 400,
      state: "tracked",
      criteria: [
        {
          key: "sleep",
          points: 0,
          maximum: 100,
          inputs: { nights: 0, averageScore: null },
        },
        {
          key: "alcohol",
          points: 0,
          maximum: 100,
          inputs: {
            weeks: 0,
            daysElapsed: 0,
            alcoholFreeDays: 0,
            alcoholFreeDaysPerWeek: null,
            alcoholFreeDaysTarget: 5,
            weeklyDrinkLimit: 7,
            weeksWithinLimit: 0,
            comparedWeeks: 0,
            weeksNotAbovePrevious: 0,
          },
        },
        {
          key: "running",
          points: 0,
          maximum: 100,
          inputs: { distanceKm: 0, runs: 0, weeklyGoalKm: null, targetKm: 40 },
        },
        {
          key: "weight",
          points: 0,
          maximum: 100,
          inputs: { headline: null, weightKg: null, weightDate: null },
        },
      ],
    },
    {
      key: "learning",
      change: 0,
      points: 0,
      maximum: 300,
      state: "tracked",
      criteria: [
        {
          key: "englishEpisodes",
          points: 0,
          maximum: 120,
          inputs: {
            count: 0,
            weeklyTarget: 5,
            cappedCount: 0,
            windowTarget: 21.428571,
          },
        },
        {
          key: "reading",
          points: 0,
          maximum: 120,
          inputs: {
            count: 0,
            weeklyTarget: 100,
            cappedCount: 0,
            windowTarget: 428.571429,
          },
        },
        {
          key: "vocabulary",
          points: 0,
          maximum: 60,
          inputs: {
            count: 0,
            weeklyTarget: 30,
            cappedCount: 0,
            windowTarget: 128.571429,
          },
        },
      ],
    },
    {
      key: "social",
      change: 0,
      points: 0,
      maximum: 300,
      state: "tracked",
      criteria: [
        {
          key: "outings",
          points: 0,
          maximum: 300,
          inputs: {
            count: 0,
            weeklyTarget: 2,
            cappedCount: 0,
            windowTarget: 8.571429,
          },
        },
      ],
    },
  ],
};

function sundayOf(day: CalendarDateText): CalendarDateText {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, (DAYS_PER_WEEK - weekday) % DAYS_PER_WEEK);
}

export function pillarsOf(
  total: number,
): ScoreHistoryResponse["weeks"][number]["pillars"] {
  const health = Math.round(total * HEALTH_SHARE);
  const social = Math.round(total * SOCIAL_SHARE);
  return [
    { key: "health", points: health },
    { key: "learning", points: total - health - social },
    { key: "social", points: social },
  ];
}

export function scoreHistory(
  from: CalendarDateText,
  to: CalendarDateText,
  totalOf: (index: number) => number,
): ScoreHistoryResponse {
  const weeks: ScoreHistoryResponse["weeks"] = [];
  for (
    let sunday = sundayOf(from);
    addDays(sunday, 1 - DAYS_PER_WEEK) <= to;
    sunday = addDays(sunday, DAYS_PER_WEEK)
  ) {
    const date = sunday <= to ? sunday : to;
    const total = totalOf(weeks.length);
    weeks.push({
      week: isoWeekOf(date),
      date,
      total,
      pillars: pillarsOf(total),
    });
  }
  return { weeks };
}
