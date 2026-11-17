import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  compareCalendarDates,
} from "../calendar/calendar-date.js";

export const SCORE_POINTS_PER_XP = 10;
export const DAILY_XP_MAXIMUM = 100;
export const FREEZE_AFTER_DAYS = 2;

export const ACHIEVEMENT_TIERS = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "diamond",
] as const;

export type AchievementTier = (typeof ACHIEVEMENT_TIERS)[number];

export const TIER_XP: Readonly<Record<AchievementTier, number>> = {
  bronze: 50,
  silver: 100,
  gold: 200,
  platinum: 400,
  diamond: 800,
};

export interface DailyXp {
  readonly date: CalendarDate;
  readonly score: number;
  readonly xp: number;
}

export function dailyXpOf(scoreTotal: number): number {
  return Math.min(
    DAILY_XP_MAXIMUM,
    Math.max(0, Math.floor(scoreTotal / SCORE_POINTS_PER_XP)),
  );
}

export function tierRank(tier: AchievementTier): number {
  return ACHIEVEMENT_TIERS.indexOf(tier) + 1;
}

export function lastFreezableDay(today: CalendarDate): CalendarDate {
  return addDays(today, -FREEZE_AFTER_DAYS);
}

export function daysToFreeze(
  lastFrozen: CalendarDate | null,
  firstDataDay: CalendarDate | null,
  today: CalendarDate,
): readonly CalendarDate[] {
  const from = lastFrozen === null ? firstDataDay : addDays(lastFrozen, 1);
  const to = lastFreezableDay(today);
  return from === null || compareCalendarDates(from, to) > 0
    ? []
    : calendarDateRange(from, to);
}

export function pendingDays(
  lastFrozen: CalendarDate | null,
  firstDataDay: CalendarDate | null,
  today: CalendarDate,
): readonly CalendarDate[] {
  const afterFrozen = lastFrozen === null ? null : addDays(lastFrozen, 1);
  const earliestPending = lastFreezableDay(addDays(today, 1));
  const candidates = [afterFrozen ?? firstDataDay ?? today, earliestPending];
  const from = candidates.reduce((latest, date) =>
    compareCalendarDates(date, latest) > 0 ? date : latest,
  );
  return compareCalendarDates(from, today) > 0
    ? []
    : calendarDateRange(from, today);
}
