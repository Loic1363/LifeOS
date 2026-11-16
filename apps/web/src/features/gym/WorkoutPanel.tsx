import {
  GYM_WORKOUT_NOTES_MAX_LENGTH,
  type CalendarDateText,
  type GymRoutine,
  type GymWorkout,
} from "@lifeos/contracts";
import { useEffect, useRef, useState, type ReactElement } from "react";
import {
  toLocalDate,
  useDefaultDay,
  useGymActions,
  useGymRoutines,
} from "../../data";
import { formatDate, formatWorkoutSize } from "../../style";
import {
  Button,
  DateField,
  InlineConfirm,
  SidePanel,
  TextArea,
  TextField,
  TimeField,
  figureHost,
} from "../../ui";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import { ExerciseFigure } from "./ExerciseFigure";
import { ExercisePicker } from "./ExercisePicker";
import styles from "./gym.module.css";
import { amountLabelOf, amountUnitOf, isWeighted } from "./gym-labels";
import { useWorkoutEntry, type WorkoutEntry } from "./use-workout-entry";
import {
  draftOfSession,
  isAmountText,
  isMinutesText,
  isWeightText,
  setCountOf,
  withExercise,
  withRepeatedSet,
  withSetEdited,
  withoutSet,
  type ExerciseBlock,
} from "./workout-draft";

export interface WorkoutPanelProps {
  open: boolean;
  day: CalendarDateText;
  workout?: GymWorkout | null;
  routineId?: number | null;
  delayMilliseconds?: number;
  onClose: () => void;
}

export const ROUTINE_FAILED = "The routine couldn't be loaded.";
export const NOT_SAVED_YET = "Not saved yet";
export const SAVES_AUTOMATICALLY = "Changes save automatically";
export const REMOVAL_FAILED = "The workout couldn't be removed.";

interface BlockProps {
  block: ExerciseBlock;
  entry: WorkoutEntry;
}

function ExerciseBlockView({ block, entry }: BlockProps): ReactElement {
  const { exercise } = block;
  const amountLabel = amountLabelOf(exercise);
  return (
    <section
      className={styles["block"]}
      aria-label={exercise.name}
      {...figureHost}
    >
      <header className={styles["blockHead"]}>
        <ExerciseFigure exercise={exercise} />
        <h3 className={styles["blockName"]}>{exercise.name}</h3>
      </header>
      <ol className={styles["sets"]}>
        {block.sets.map((set, index) => {
          const position = `set ${String(index + 1)} of ${exercise.name}`;
          return (
            <li
              key={set.key}
              className={styles["set"]}
              data-invalid={entry.invalidSets.has(set.key)}
            >
              <span className={styles["setNumber"]}>
                Set {String(index + 1)}
              </span>
              <TextField
                label={`${amountLabel}, ${position}`}
                labelHidden
                value={set.amount}
                width="md"
                inputMode="numeric"
                suffix={amountUnitOf(exercise)}
                onChange={(amount) => {
                  if (isAmountText(amount)) {
                    entry.edit((draft) =>
                      withSetEdited(draft, block.key, set.key, { amount }),
                    );
                  }
                }}
              />
              {isWeighted(exercise) && (
                <TextField
                  label={`Weight, ${position}`}
                  labelHidden
                  value={set.weight}
                  width="md"
                  inputMode="decimal"
                  suffix="kg"
                  onChange={(weight) => {
                    if (isWeightText(weight)) {
                      entry.edit((draft) =>
                        withSetEdited(draft, block.key, set.key, { weight }),
                      );
                    }
                  }}
                />
              )}
              <span className={styles["setRemoval"]}>
                <InlineConfirm
                  action="Remove"
                  actionLabel={`Remove ${position}`}
                  question="Remove this set?"
                  onConfirm={() => {
                    entry.edit((draft) =>
                      withoutSet(draft, block.key, set.key),
                    );
                  }}
                />
              </span>
            </li>
          );
        })}
      </ol>
      <div className={styles["rowActions"]}>
        <Button
          onClick={() => {
            entry.edit((draft) => withRepeatedSet(draft, block.key));
          }}
        >
          Add set
        </Button>
      </div>
    </section>
  );
}

interface RoutineChoiceProps {
  routines: readonly GymRoutine[];
  onChoose: (routine: GymRoutine) => void;
}

function RoutineChoice({
  routines,
  onChoose,
}: RoutineChoiceProps): ReactElement | null {
  if (routines.length === 0) {
    return null;
  }
  return (
    <div className={styles["routineChoice"]} role="group" aria-label="Routines">
      <p className={styles["note"]}>Start from a routine</p>
      <div className={styles["rowActions"]}>
        {routines.map((routine) => (
          <Button
            key={routine.id}
            onClick={() => {
              onChoose(routine);
            }}
          >
            {routine.name}
          </Button>
        ))}
      </div>
    </div>
  );
}

function OpenWorkoutPanel({
  day,
  workout = null,
  routineId = null,
  delayMilliseconds,
  onClose,
}: Omit<WorkoutPanelProps, "open">): ReactElement {
  const actions = useGymActions();
  const routines = useGymRoutines();
  const today = useDefaultDay().data?.date;
  const entry = useWorkoutEntry({
    day,
    workout,
    ...(delayMilliseconds === undefined ? {} : { delayMilliseconds }),
  });
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const { edit, load } = entry;
  const startedFrom = useRef<number | null>(null);

  const startFrom = async (id: number): Promise<void> => {
    setFailure(undefined);
    try {
      const session = await actions.loadRoutineSession(id);
      load(draftOfSession(session));
    } catch {
      setFailure(ROUTINE_FAILED);
    }
  };

  useEffect(() => {
    if (routineId !== null && startedFrom.current !== routineId) {
      startedFrom.current = routineId;
      void startFrom(routineId);
    }
  });

  const done = (): void => {
    entry.save();
    onClose();
  };

  const close = (): void => {
    entry.flush();
    onClose();
  };

  const remove = async (): Promise<void> => {
    try {
      await entry.remove();
      onClose();
    } catch {
      setFailure(REMOVAL_FAILED);
    }
  };

  const { draft } = entry;
  const empty = draft.blocks.length === 0;

  return (
    <SidePanel
      open
      label="Log workout"
      closeLabel="Close the workout panel"
      onClose={close}
      header={
        <>
          <div className={styles["panelHeading"]}>
            <h2 className={styles["panelTitle"]}>Log workout</h2>
            <p className={styles["note"]}>
              {formatDate(toLocalDate(entry.day))}
              {draft.routineName === null ? "" : ` · ${draft.routineName}`}
            </p>
          </div>
          <span className={styles["panelStatus"]}>
            <SaveStatusNote entry={entry} indicator="dot" />
          </span>
        </>
      }
      footer={
        <>
          <span className={styles["footnote"]} role="status">
            {entry.heldBack ??
              (entry.awaitsFirstSave ? NOT_SAVED_YET : SAVES_AUTOMATICALLY)}
          </span>
          {entry.workoutId !== null && (
            <InlineConfirm
              action="Remove workout"
              question="Remove this workout?"
              confirm="Remove"
              onConfirm={() => {
                void remove();
              }}
            />
          )}
          <Button variant="primary" onClick={done}>
            Done
          </Button>
        </>
      }
    >
      <div className={styles["panelBody"]}>
        {failure !== undefined && (
          <p className={styles["failure"]} role="alert">
            {failure}
          </p>
        )}
        {empty && (
          <RoutineChoice
            routines={routines.data?.routines ?? []}
            onChoose={(routine) => {
              void startFrom(routine.id);
            }}
          />
        )}
        {!empty && (
          <p className={styles["panelSummary"]}>
            {formatWorkoutSize(draft.blocks.length, setCountOf(draft))}
          </p>
        )}
        {draft.blocks.map((block) => (
          <ExerciseBlockView key={block.key} block={block} entry={entry} />
        ))}
        <ExercisePicker
          label="Add exercise"
          excludedIds={draft.blocks.map((block) => block.exercise.id)}
          onPick={(exercise) => {
            edit((current) => withExercise(current, exercise));
          }}
        />
        <div className={styles["details"]}>
          <label className={styles["detail"]}>
            <span className={styles["detailLabel"]}>Day</span>
            <DateField
              label="Day of the workout"
              value={entry.day}
              {...(today === undefined ? {} : { max: today })}
              onChange={(target) => {
                if (today === undefined || target <= today) {
                  entry.moveTo(target);
                }
              }}
            />
          </label>
          <div className={styles["detail"]}>
            <span className={styles["detailLabel"]}>Start</span>
            <TimeField
              label="Start time"
              value={draft.start}
              layout="field"
              onCommit={(start) => {
                edit((current) => ({ ...current, start }));
              }}
              onClear={() => {
                edit((current) => ({ ...current, start: null }));
              }}
            />
          </div>
          <TextField
            label="Duration"
            value={draft.durationMinutes}
            width="md"
            inputMode="numeric"
            suffix="min"
            onChange={(durationMinutes) => {
              if (isMinutesText(durationMinutes)) {
                edit((current) => ({ ...current, durationMinutes }));
              }
            }}
          />
        </div>
        <TextArea
          label="Notes"
          value={draft.notes}
          maxLength={GYM_WORKOUT_NOTES_MAX_LENGTH}
          placeholder="Anything worth remembering about this workout…"
          onChange={(notes) => {
            edit((current) => ({ ...current, notes }));
          }}
        />
      </div>
    </SidePanel>
  );
}

export function WorkoutPanel({
  open,
  ...panel
}: WorkoutPanelProps): ReactElement | null {
  return open ? <OpenWorkoutPanel {...panel} /> : null;
}
