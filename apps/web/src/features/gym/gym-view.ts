import type {
  GymExerciseProgress,
  GymRoutine,
  GymWeek,
  GymWorkout,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatDate,
  formatDayMonth,
  formatDayRange,
  formatExerciseCount,
  formatGymVolume,
  formatPlannedSets,
  formatRestSeconds,
  formatSessions,
  formatSet,
  formatSetCount,
  formatWeekNumber,
  formatWeekdaySpan,
  formatWorkoutDuration,
  formatWorkoutSize,
  englishWording,
} from "../../style";
import type { ChartBar, SelectOptionGroup } from "../../ui";
import { setTextsOf } from "./gym-labels";

export const WORKOUT_WITHOUT_ROUTINE = "Workout";
export const NO_DURATION = "—";
export const NEVER_DONE = "Not done yet";

export interface WeekHeadline {
  readonly sessions: string;
  readonly span: string;
  readonly fraction: number;
}

export interface PlannedLine {
  readonly key: number;
  readonly name: string;
  readonly plan: string;
}

export interface RoutineCardView {
  readonly routine: GymRoutine;
  readonly summary: string;
  readonly lastDone: string;
  readonly plan: readonly PlannedLine[];
}

export interface RecentWorkoutView {
  readonly workout: GymWorkout;
  readonly date: string;
  readonly title: string;
  readonly size: string;
  readonly duration: string;
  readonly label: string;
}

export function weekHeadline(week: GymWeek): WeekHeadline {
  return {
    sessions: formatSessions(week.sessions, week.target),
    span: `This week · ${formatWeekdaySpan(toLocalDate(week.from), toLocalDate(week.to))}`,
    fraction: Math.min(1, week.sessions / week.target),
  };
}

export function routineCard(routine: GymRoutine): RoutineCardView {
  const sets = routine.exercises.reduce(
    (total, planned) => total + planned.sets,
    0,
  );
  return {
    routine,
    summary: [
      formatExerciseCount(routine.exercises.length),
      formatSetCount(sets),
      formatRestSeconds(routine.restSeconds).toLowerCase(),
    ].join(" · "),
    lastDone:
      routine.lastWorkoutDay === null
        ? NEVER_DONE
        : `Last done ${formatDayMonth(toLocalDate(routine.lastWorkoutDay))}`,
    plan: routine.exercises.map((planned) => ({
      key: planned.exercise.id,
      name: planned.exercise.name,
      plan: formatPlannedSets(
        planned.sets,
        setTextsOf(planned.exercise, planned, englishWording),
      ),
    })),
  };
}

export function recentWorkout(workout: GymWorkout): RecentWorkoutView {
  const date = formatDate(toLocalDate(workout.day));
  const title = workout.routineName ?? WORKOUT_WITHOUT_ROUTINE;
  const size = formatWorkoutSize(workout.totals.exercises, workout.totals.sets);
  const duration =
    workout.durationSeconds === null
      ? NO_DURATION
      : formatWorkoutDuration(workout.durationSeconds);
  return {
    workout,
    date,
    title,
    size,
    duration,
    label: `Open the workout of ${date}: ${title}, ${size}`,
  };
}

export function progressOptions(
  exercises: readonly GymExerciseProgress[],
): readonly SelectOptionGroup[] {
  return [
    {
      label: "Exercise",
      options: exercises.map(({ exercise }) => ({
        value: String(exercise.id),
        label: exercise.name,
      })),
    },
  ];
}

export function chosenProgress(
  exercises: readonly GymExerciseProgress[],
  chosenId: number | null,
): GymExerciseProgress | null {
  return (
    exercises.find(({ exercise }) => exercise.id === chosenId) ??
    exercises[0] ??
    null
  );
}

export function bestSetText(progress: GymExerciseProgress): string {
  const { bestSet, exercise } = progress;
  return `${formatSet(setTextsOf(exercise, bestSet, englishWording))} on ${formatDayMonth(toLocalDate(bestSet.day))}`;
}

export function volumeBars(progress: GymExerciseProgress): readonly ChartBar[] {
  return progress.weeks.map((week) => ({
    key: week.isoWeek,
    label: formatWeekNumber(week.isoWeek),
    title: `${formatWeekNumber(week.isoWeek)} · ${formatDayRange(toLocalDate(week.from), toLocalDate(week.to))}`,
    value: week.volume,
    valueText:
      week.sets === 0
        ? "No set"
        : `${formatGymVolume(week.volume, progress.volumeUnit)} · ${formatSetCount(week.sets)}`,
  }));
}

export function volumeSummary(progress: GymExerciseProgress): string {
  const { weeks, volumeUnit, exercise } = progress;
  const active = weeks.filter((week) => week.sets > 0);
  const latest = weeks.at(-1);
  const total = weeks.reduce((sum, week) => sum + week.volume, 0);
  return [
    `${exercise.name} over ${String(weeks.length)} weeks: ${formatGymVolume(total, volumeUnit)} in ${String(active.length)} ${active.length === 1 ? "week" : "weeks"} with a set.`,
    ...(latest === undefined
      ? []
      : [`This week ${formatGymVolume(latest.volume, volumeUnit)}.`]),
  ].join(" ");
}

export function volumeTick(
  progress: GymExerciseProgress,
): (value: number) => string {
  return (value) => formatGymVolume(Math.round(value), progress.volumeUnit);
}
