import { addDays } from "../calendar/calendar-date.js";
import { MINUTES_PER_DAY } from "../calendar/time-of-day.js";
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
    startDate: workout.day,
    recurring: false,
    run: null,
  } as const;
  if (startMinute === null) {
    return {
      ...shared,
      allDay: true,
      startMinute: null,
      endDate: workout.day,
      endMinute: null,
    };
  }
  if (durationSeconds === null) {
    return {
      ...shared,
      allDay: false,
      startMinute,
      endDate: workout.day,
      endMinute: null,
    };
  }
  const lastMinute =
    startMinute + Math.max(1, Math.round(durationSeconds / SECONDS_PER_MINUTE));
  return {
    ...shared,
    allDay: false,
    startMinute,
    endDate: addDays(workout.day, Math.floor(lastMinute / MINUTES_PER_DAY)),
    endMinute: lastMinute % MINUTES_PER_DAY,
  };
}
