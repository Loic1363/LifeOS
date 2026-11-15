import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../calendar/calendar-date.js";
import { type WorkoutDetails, exerciseIdsOf } from "./workout.js";

export const GYM_SESSION_MIN_SETS = 3;

export interface DaySets {
  readonly date: CalendarDate;
  readonly sets: number;
}

export interface GymDaySummary {
  readonly workouts: number;
  readonly exercises: number;
  readonly sets: number;
  readonly session: boolean;
}

export function isGymSession(sets: number): boolean {
  return sets >= GYM_SESSION_MIN_SETS;
}

export function setsPerDay(
  workouts: readonly WorkoutDetails[],
): readonly DaySets[] {
  const byDay = new Map<string, DaySets>();
  for (const workout of workouts) {
    const key = formatCalendarDate(workout.day);
    byDay.set(key, {
      date: workout.day,
      sets: (byDay.get(key)?.sets ?? 0) + workout.sets.length,
    });
  }
  return [...byDay.values()].sort((left, right) =>
    compareCalendarDates(left.date, right.date),
  );
}

export function sessionDays(days: readonly DaySets[]): readonly CalendarDate[] {
  return days.filter((day) => isGymSession(day.sets)).map((day) => day.date);
}

export function sessionsBetween(
  days: readonly DaySets[],
  from: CalendarDate,
  to: CalendarDate,
): number {
  return sessionDays(days).filter(
    (date) =>
      compareCalendarDates(date, from) >= 0 &&
      compareCalendarDates(date, to) <= 0,
  ).length;
}

export function gymDaySummary(
  workouts: readonly WorkoutDetails[],
): GymDaySummary {
  const sets = workouts.flatMap((workout) => workout.sets);
  return {
    workouts: workouts.length,
    exercises: exerciseIdsOf(sets).length,
    sets: sets.length,
    session: isGymSession(sets.length),
  };
}
