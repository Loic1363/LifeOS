import type { CalendarDateText, GymWorkout } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useGymDay, useGymRoutines } from "../../data";
import {
  formatGymDay,
  formatWorkoutDuration,
  formatWorkoutSize,
} from "../../style";
import { Button, PanelSection } from "../../ui";
import styles from "./gym.module.css";
import { WORKOUT_WITHOUT_ROUTINE } from "./gym-view";

export interface GymEntrySectionProps {
  date: CalendarDateText;
  onLogWorkout: (workout: GymWorkout | null) => void;
  onStartRoutine: (routineId: number) => void;
}

export const GYM_DAY_FAILED = "Couldn't load the workouts of this day";
export const NO_ROUTINE_TO_START =
  "No routine yet. Create one on the Gym page.";

function workoutDetail(workout: GymWorkout): string {
  return [
    formatWorkoutSize(workout.totals.exercises, workout.totals.sets),
    ...(workout.start === null ? [] : [workout.start]),
    ...(workout.durationSeconds === null
      ? []
      : [formatWorkoutDuration(workout.durationSeconds)]),
  ].join(" · ");
}

export function GymEntrySection({
  date,
  onLogWorkout,
  onStartRoutine,
}: GymEntrySectionProps): ReactElement {
  const day = useGymDay(date);
  const routines = useGymRoutines();
  const [choosing, setChoosing] = useState(false);
  const data = day.data?.date === date ? day.data : undefined;
  const available = routines.data?.routines ?? [];

  const start = (): void => {
    const [only, ...others] = available;
    if (only !== undefined && others.length === 0) {
      onStartRoutine(only.id);
    } else {
      setChoosing(true);
    }
  };

  return (
    <PanelSection
      marker="gym"
      title="Gym"
      summary={
        data === undefined
          ? ""
          : formatGymDay({
              exercises: data.summary.exercises,
              sets: data.summary.sets,
              workouts: data.summary.workouts,
            })
      }
      anchor="gym"
      {...(day.isError ? { error: GYM_DAY_FAILED } : {})}
    >
      {data !== undefined && data.workouts.length > 0 && (
        <ul
          className={styles["entryWorkouts"]}
          aria-label="Workouts of the day"
        >
          {data.workouts.map((workout) => {
            const title = workout.routineName ?? WORKOUT_WITHOUT_ROUTINE;
            const detail = workoutDetail(workout);
            return (
              <li key={workout.id}>
                <button
                  type="button"
                  className={styles["entryWorkout"]}
                  aria-label={`Open ${title}: ${detail}`}
                  onClick={() => {
                    onLogWorkout(workout);
                  }}
                >
                  <span className={styles["entryWorkoutTitle"]}>{title}</span>
                  <span className={styles["entryWorkoutDetail"]}>{detail}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className={styles["rowActions"]}>
        <Button
          onClick={() => {
            onLogWorkout(null);
          }}
        >
          Log workout
        </Button>
        <Button disabled={routines.data === undefined} onClick={start}>
          Start routine
        </Button>
      </div>
      {choosing &&
        (available.length === 0 ? (
          <p className={styles["note"]} role="status">
            {NO_ROUTINE_TO_START}
          </p>
        ) : (
          <div
            className={styles["routineChoice"]}
            role="group"
            aria-label="Routine to start"
          >
            <p className={styles["note"]}>Which routine?</p>
            <div className={styles["rowActions"]}>
              {available.map((routine) => (
                <Button
                  key={routine.id}
                  onClick={() => {
                    onStartRoutine(routine.id);
                  }}
                >
                  {routine.name}
                </Button>
              ))}
            </div>
          </div>
        ))}
    </PanelSection>
  );
}
