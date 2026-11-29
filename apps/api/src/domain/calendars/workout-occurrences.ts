import { calendarMomentOf, minuteOfLogDay } from "../calendar/log-day-time.js";
import type { Workout } from "../gym/workout.js";
import type { Occurrence } from "./occurrence.js";

export const WORKOUT_TITLE = "Workout";

const SECONDS_PER_MINUTE = 60;

export function workoutOccurrence(
  workout: Workout,
  routineName: string | null,
): Occurrence {
  const { startMinute, durationSeconds } = workout;
  const shared = {
    key: `workout-${String(workout.id)}`,
    kind: "workout",
    calendarId: null,
    source: "workouts",
    eventId: null,
    title: routineName ?? WORKOUT_TITLE,
    recurring: false,
    run: null,
    plan: null,
  } as const;
  if (startMinute === null) {
    return {
      ...shared,
      allDay: true,
      startDate: workout.day,
      startMinute: null,
      endDate: workout.day,
      endMinute: null,
    };
  }
  const firstMinute = minuteOfLogDay(startMinute);
  const start = calendarMomentOf(workout.day, firstMinute);
  if (durationSeconds === null) {
    return {
      ...shared,
      allDay: false,
      startDate: start.date,
      startMinute: start.minute,
      endDate: start.date,
      endMinute: null,
    };
  }
  const end = calendarMomentOf(
    workout.day,
    firstMinute + Math.max(1, Math.round(durationSeconds / SECONDS_PER_MINUTE)),
  );
  return {
    ...shared,
    allDay: false,
    startDate: start.date,
    startMinute: start.minute,
    endDate: end.date,
    endMinute: end.minute,
  };
}
