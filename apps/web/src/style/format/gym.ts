import { formatDuration, formatWeight } from "./quantities";

const SEPARATOR = " · ";
const SIDES = 2;
const SECONDS_PER_MINUTE = 60;
const THOUSANDS_GROUP = /\B(?=(\d{3})+(?!\d))/g;

export const NO_WORKOUT = "No workout";

export type GymVolumeUnitName = "kg" | "reps" | "seconds";

export interface SetTexts {
  readonly reps: number | null;
  readonly seconds: number | null;
  readonly weightKg: number | null;
  readonly sideNoun: string | null;
}

export interface GymCounts {
  readonly exercises: number;
  readonly sets: number;
  readonly workouts: number;
}

function counted(count: number, singular: string): string {
  return `${String(count)} ${count === 1 ? singular : `${singular}s`}`;
}

function grouped(value: number): string {
  const [whole = "0", decimals] = String(value).split(".");
  const groupedWhole = whole.replace(THOUSANDS_GROUP, ",");
  return decimals === undefined ? groupedWhole : `${groupedWhole}.${decimals}`;
}

function present(parts: readonly (string | null)[]): readonly string[] {
  return parts.filter((part): part is string => part !== null);
}

export function formatReps(reps: number): string {
  return counted(reps, "rep");
}

export function formatRepsPerSide(perSide: number, sideNoun: string): string {
  return `${formatReps(perSide * SIDES)}${SEPARATOR}${String(perSide)} per ${sideNoun}`;
}

export function formatHold(seconds: number): string {
  return `${String(seconds)} s`;
}

export function formatSetAmount(set: SetTexts): string {
  if (set.seconds !== null) {
    return formatHold(set.seconds);
  }
  const reps = set.reps ?? 0;
  return set.sideNoun === null
    ? formatReps(reps)
    : formatRepsPerSide(reps, set.sideNoun);
}

export function formatSet(set: SetTexts): string {
  return present([
    formatSetAmount(set),
    set.weightKg === null ? null : formatWeight(set.weightKg),
  ]).join(SEPARATOR);
}

export function formatPlannedSets(sets: number, set: SetTexts): string {
  const amount =
    set.seconds !== null ? formatHold(set.seconds) : String(set.reps ?? 0);
  return present([
    `${String(sets)} × ${amount}`,
    set.sideNoun === null || set.seconds !== null
      ? null
      : `per ${set.sideNoun}`,
    set.weightKg === null ? null : formatWeight(set.weightKg),
  ]).join(SEPARATOR);
}

export function formatExerciseCount(exercises: number): string {
  return counted(exercises, "exercise");
}

export function formatSetCount(sets: number): string {
  return counted(sets, "set");
}

export function formatWorkoutCount(workouts: number): string {
  return counted(workouts, "workout");
}

export function formatWorkoutSize(exercises: number, sets: number): string {
  return `${formatExerciseCount(exercises)}${SEPARATOR}${formatSetCount(sets)}`;
}

export function formatGymDay({ exercises, sets, workouts }: GymCounts): string {
  if (workouts === 0) {
    return NO_WORKOUT;
  }
  return present([
    formatWorkoutSize(exercises, sets),
    workouts > 1 ? formatWorkoutCount(workouts) : null,
  ]).join(SEPARATOR);
}

export function formatSessions(sessions: number, target: number): string {
  return `${String(sessions)} of ${counted(target, "session")}`;
}

export function formatLoad(kilograms: number): string {
  return `${grouped(kilograms)} kg`;
}

export function formatWorkoutDuration(seconds: number): string {
  return seconds < SECONDS_PER_MINUTE
    ? formatHold(seconds)
    : formatDuration(seconds);
}

export function formatGymVolume(
  volume: number,
  unit: GymVolumeUnitName,
): string {
  switch (unit) {
    case "kg":
      return formatLoad(volume);
    case "reps":
      return formatReps(volume);
    case "seconds":
      return volume < SECONDS_PER_MINUTE
        ? formatHold(volume)
        : `${String(Math.floor(volume / SECONDS_PER_MINUTE))} min ${String(volume % SECONDS_PER_MINUTE).padStart(2, "0")} s`;
  }
}

export function formatRestSeconds(seconds: number): string {
  return `Rest ${formatHold(seconds)}`;
}
