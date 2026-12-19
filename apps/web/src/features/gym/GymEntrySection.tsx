import type { CalendarDateText, GymWorkout } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useGymDay, useGymRoutines } from "../../data";
import type { Wording } from "../../style";
import { Button, PanelSection, useWording } from "../../ui";
import styles from "./gym.module.css";

export interface GymEntrySectionProps {
  date: CalendarDateText;
  onLogWorkout: (workout: GymWorkout | null) => void;
  onStartRoutine: (routineId: number) => void;
}

function workoutDetail(workout: GymWorkout, wording: Wording): string {
  const { formatWorkoutDuration, formatWorkoutSize } = wording.formats;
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
  const wording = useWording();
  const words = wording.messages.entry.gym;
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
      title={words.title}
      summary={
        data === undefined
          ? ""
          : wording.formats.formatGymDay({
              exercises: data.summary.exercises,
              sets: data.summary.sets,
              workouts: data.summary.workouts,
            })
      }
      anchor="gym"
      {...(day.isError ? { error: words.dayFailed } : {})}
    >
      {data !== undefined && data.workouts.length > 0 && (
        <ul
          className={styles["entryWorkouts"]}
          aria-label={words.workoutsOfTheDay}
        >
          {data.workouts.map((workout) => {
            const title = workout.routineName ?? words.workout;
            const detail = workoutDetail(workout, wording);
            return (
              <li key={workout.id}>
                <button
                  type="button"
                  className={styles["entryWorkout"]}
                  aria-label={words.open(title, detail)}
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
          {words.logWorkout}
        </Button>
        <Button disabled={routines.data === undefined} onClick={start}>
          {words.startRoutine}
        </Button>
      </div>
      {choosing &&
        (available.length === 0 ? (
          <p className={styles["note"]} role="status">
            {words.noRoutine}
          </p>
        ) : (
          <div
            className={styles["routineChoice"]}
            role="group"
            aria-label={words.routineToStart}
          >
            <p className={styles["note"]}>{words.whichRoutine}</p>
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
