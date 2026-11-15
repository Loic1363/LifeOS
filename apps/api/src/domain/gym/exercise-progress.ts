import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../calendar/iso-week.js";
import type { ExerciseDetails } from "./exercise.js";
import {
  type SetAmounts,
  holdSecondsOf,
  loadKgOf,
  repetitionsOf,
} from "./set-amounts.js";
import type { Workout } from "./workout.js";

export const VOLUME_UNITS = ["kg", "reps", "seconds"] as const;

export type VolumeUnit = (typeof VOLUME_UNITS)[number];

export interface DatedSet extends SetAmounts {
  readonly day: CalendarDate;
}

export interface WeekVolume {
  readonly week: IsoWeek;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly volume: number;
  readonly sets: number;
}

export function datedSetsOf(
  workouts: readonly Workout[],
  exerciseId: number,
): readonly DatedSet[] {
  return workouts.flatMap((workout) =>
    workout.sets
      .filter((set) => set.exerciseId === exerciseId)
      .map(({ reps, seconds, weightKg }) => ({
        day: workout.day,
        reps,
        seconds,
        weightKg,
      })),
  );
}

export function volumeUnitOf(exercise: ExerciseDetails): VolumeUnit {
  if (exercise.measure === "seconds") {
    return "seconds";
  }
  return exercise.load === "weighted" ? "kg" : "reps";
}

export function setVolume(
  exercise: ExerciseDetails,
  amounts: SetAmounts,
): number {
  switch (volumeUnitOf(exercise)) {
    case "seconds":
      return holdSecondsOf(exercise, amounts);
    case "kg":
      return loadKgOf(exercise, amounts);
    case "reps":
      return repetitionsOf(exercise, amounts);
  }
}

function effortOf(exercise: ExerciseDetails, amounts: SetAmounts): number {
  return exercise.measure === "seconds"
    ? (amounts.seconds ?? 0)
    : (amounts.reps ?? 0);
}

function beats(
  exercise: ExerciseDetails,
  candidate: DatedSet,
  best: DatedSet,
): boolean {
  const weight = (candidate.weightKg ?? 0) - (best.weightKg ?? 0);
  if (weight !== 0) {
    return weight > 0;
  }
  const effort = effortOf(exercise, candidate) - effortOf(exercise, best);
  if (effort !== 0) {
    return effort > 0;
  }
  return compareCalendarDates(candidate.day, best.day) < 0;
}

export function bestSet(
  exercise: ExerciseDetails,
  sets: readonly DatedSet[],
): DatedSet | null {
  return sets.reduce<DatedSet | null>(
    (best, candidate) =>
      best === null || beats(exercise, candidate, best) ? candidate : best,
    null,
  );
}

export function latestDay(sets: readonly DatedSet[]): CalendarDate | null {
  return sets.reduce<CalendarDate | null>(
    (latest, set) =>
      latest === null || compareCalendarDates(set.day, latest) > 0
        ? set.day
        : latest,
    null,
  );
}

export function weeklyVolumes(
  exercise: ExerciseDetails,
  sets: readonly DatedSet[],
  endingOn: CalendarDate,
  weeks: number,
): readonly WeekVolume[] {
  const lastMonday = isoWeekStart(isoWeekOf(endingOn));
  return Array.from({ length: weeks }, (_, index) => {
    const from = addDays(lastMonday, (index - weeks + 1) * DAYS_PER_WEEK);
    const week = isoWeekOf(from);
    const to = isoWeekEnd(week);
    const within = sets.filter(
      (set) =>
        compareCalendarDates(set.day, from) >= 0 &&
        compareCalendarDates(set.day, to) <= 0,
    );
    return {
      week,
      from,
      to,
      volume: within.reduce((sum, set) => sum + setVolume(exercise, set), 0),
      sets: within.length,
    };
  });
}
