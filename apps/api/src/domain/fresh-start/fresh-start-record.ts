import { type CalendarDate, nextDay } from "../calendar/calendar-date.js";
import type { ResetCategory } from "./reset-categories.js";

export interface TrackingStart {
  readonly startDate: CalendarDate;
  readonly resetAt: Date;
  readonly milestonesFrom: CalendarDate;
}

export function milestonesStartAfter(
  startDate: CalendarDate,
  categories: readonly ResetCategory[],
): CalendarDate {
  return categories.includes("milestones") ? nextDay(startDate) : startDate;
}

export interface BackupReference {
  readonly name: string;
  readonly createdAt: Date;
}

export interface FreshStartRecord {
  readonly performedAt: Date;
  readonly startDate: CalendarDate;
  readonly categories: readonly ResetCategory[];
  readonly backup: BackupReference;
  readonly todayWeightKg: number;
  readonly estimatedDays: number;
}
