import type { RoutineDetails } from "./routine.js";
import type { SetAmounts } from "./set-amounts.js";
import type { WorkoutDetails } from "./workout.js";

export interface SessionExercise {
  readonly exerciseId: number;
  readonly fromLastWorkout: boolean;
  readonly sets: readonly SetAmounts[];
}

function amountsOf({ reps, seconds, weightKg }: SetAmounts): SetAmounts {
  return { reps, seconds, weightKg };
}

export function routineSession(
  routine: RoutineDetails,
  lastWorkout: WorkoutDetails | null,
): readonly SessionExercise[] {
  return routine.exercises.map((planned) => {
    const lastSets = (lastWorkout?.sets ?? []).filter(
      (set) => set.exerciseId === planned.exerciseId,
    );
    return lastSets.length > 0
      ? {
          exerciseId: planned.exerciseId,
          fromLastWorkout: true,
          sets: lastSets.map(amountsOf),
        }
      : {
          exerciseId: planned.exerciseId,
          fromLastWorkout: false,
          sets: Array.from({ length: planned.sets }, () => amountsOf(planned)),
        };
  });
}
