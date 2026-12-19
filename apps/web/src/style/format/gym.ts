import { ENGLISH, type FormatContext } from "./format-context";
import { quantityFormats } from "./quantities";

const SEPARATOR = " · ";
const SIDES = 2;
const SECONDS_PER_MINUTE = 60;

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

function present(parts: readonly (string | null)[]): readonly string[] {
  return parts.filter((part): part is string => part !== null);
}

export function gymFormats(context: Pick<FormatContext, "tools" | "words">) {
  const { tools, words } = context;
  const { formatDuration, formatWeight } = quantityFormats(context);
  const NO_WORKOUT = words.gym.noWorkout;

  function formatReps(reps: number): string {
    return tools.count(reps, words.nouns.rep);
  }

  function formatRepsPerSide(perSide: number, sideNoun: string): string {
    return `${formatReps(perSide * SIDES)}${SEPARATOR}${tools.figure(perSide)} ${words.gym.perSide(sideNoun)}`;
  }

  function formatHold(seconds: number): string {
    return `${tools.figure(seconds)}${tools.unitSpace}s`;
  }

  function formatSetAmount(set: SetTexts): string {
    if (set.seconds !== null) {
      return formatHold(set.seconds);
    }
    const reps = set.reps ?? 0;
    return set.sideNoun === null
      ? formatReps(reps)
      : formatRepsPerSide(reps, set.sideNoun);
  }

  function formatSet(set: SetTexts): string {
    return present([
      formatSetAmount(set),
      set.weightKg === null ? null : formatWeight(set.weightKg),
    ]).join(SEPARATOR);
  }

  function formatPlannedSets(sets: number, set: SetTexts): string {
    const amount =
      set.seconds !== null ? formatHold(set.seconds) : String(set.reps ?? 0);
    return present([
      `${String(sets)} × ${amount}`,
      set.sideNoun === null || set.seconds !== null
        ? null
        : words.gym.perSide(set.sideNoun),
      set.weightKg === null ? null : formatWeight(set.weightKg),
    ]).join(SEPARATOR);
  }

  function formatExerciseCount(exercises: number): string {
    return tools.count(exercises, words.nouns.exercise);
  }

  function formatSetCount(sets: number): string {
    return tools.count(sets, words.nouns.set);
  }

  function formatWorkoutCount(workouts: number): string {
    return tools.count(workouts, words.nouns.workout);
  }

  function formatWorkoutSize(exercises: number, sets: number): string {
    return `${formatExerciseCount(exercises)}${SEPARATOR}${formatSetCount(sets)}`;
  }

  function formatGymDay({ exercises, sets, workouts }: GymCounts): string {
    if (workouts === 0) {
      return NO_WORKOUT;
    }
    return present([
      formatWorkoutSize(exercises, sets),
      workouts > 1 ? formatWorkoutCount(workouts) : null,
    ]).join(SEPARATOR);
  }

  function formatSessions(sessions: number, target: number): string {
    return words.gym.sessionsOf(sessions, target);
  }

  function formatLoad(kilograms: number): string {
    return `${tools.grouped(kilograms)}${tools.unitSpace}kg`;
  }

  function formatWorkoutDuration(seconds: number): string {
    return seconds < SECONDS_PER_MINUTE
      ? formatHold(seconds)
      : formatDuration(seconds);
  }

  function formatGymVolume(volume: number, unit: GymVolumeUnitName): string {
    switch (unit) {
      case "kg":
        return formatLoad(volume);
      case "reps":
        return formatReps(volume);
      case "seconds":
        return volume < SECONDS_PER_MINUTE
          ? formatHold(volume)
          : [
              String(Math.floor(volume / SECONDS_PER_MINUTE)),
              "min",
              String(volume % SECONDS_PER_MINUTE).padStart(2, "0"),
              "s",
            ].join(tools.unitSpace);
    }
  }

  function formatRestSeconds(seconds: number): string {
    return words.gym.rest(formatHold(seconds));
  }

  return {
    formatReps,
    formatRepsPerSide,
    formatHold,
    formatSetAmount,
    formatSet,
    formatPlannedSets,
    formatExerciseCount,
    formatSetCount,
    formatWorkoutCount,
    formatWorkoutSize,
    formatGymDay,
    formatSessions,
    formatLoad,
    formatWorkoutDuration,
    formatGymVolume,
    formatRestSeconds,
    NO_WORKOUT,
  };
}

export const {
  formatReps,
  formatRepsPerSide,
  formatHold,
  formatSetAmount,
  formatSet,
  formatPlannedSets,
  formatExerciseCount,
  formatSetCount,
  formatWorkoutCount,
  formatWorkoutSize,
  formatGymDay,
  formatSessions,
  formatLoad,
  formatWorkoutDuration,
  formatGymVolume,
  formatRestSeconds,
  NO_WORKOUT,
} = gymFormats(ENGLISH);
