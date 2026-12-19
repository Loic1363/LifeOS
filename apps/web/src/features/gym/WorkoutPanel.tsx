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
import {
  Button,
  DateField,
  InlineConfirm,
  SidePanel,
  TextArea,
  TextField,
  TimeField,
  figureHost,
  useWording,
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

interface BlockProps {
  block: ExerciseBlock;
  entry: WorkoutEntry;
}

function ExerciseBlockView({ block, entry }: BlockProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.entry.gym;
  const { exercise } = block;
  const amountLabel = amountLabelOf(exercise, wording);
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
          const position = words.setOf(index + 1, exercise.name);
          return (
            <li
              key={set.key}
              className={styles["set"]}
              data-invalid={entry.invalidSets.has(set.key)}
            >
              <span className={styles["setNumber"]}>
                {words.set(index + 1)}
              </span>
              <TextField
                label={`${amountLabel}, ${position}`}
                labelHidden
                value={set.amount}
                width="md"
                inputMode="numeric"
                suffix={amountUnitOf(exercise, wording)}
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
                  label={words.weightOf(position)}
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
                  action={words.remove}
                  actionLabel={words.removeSet(position)}
                  question={words.removeSetQuestion}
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
          {words.addSet}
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
  const words = useWording().messages.entry.gym;
  if (routines.length === 0) {
    return null;
  }
  return (
    <div
      className={styles["routineChoice"]}
      role="group"
      aria-label={words.routines}
    >
      <p className={styles["note"]}>{words.startFromRoutine}</p>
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
  const wording = useWording();
  const { formats, messages } = wording;
  const { common } = messages;
  const words = messages.entry.gym;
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
      load(draftOfSession(session, wording));
    } catch {
      setFailure(words.routineFailed);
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
      setFailure(words.removalFailed);
    }
  };

  const { draft } = entry;
  const empty = draft.blocks.length === 0;

  return (
    <SidePanel
      open
      label={words.logWorkout}
      closeLabel={words.closePanel}
      onClose={close}
      header={
        <>
          <div className={styles["panelHeading"]}>
            <h2 className={styles["panelTitle"]}>{words.logWorkout}</h2>
            <p className={styles["note"]}>
              {formats.formatCapitalized(
                formats.formatDate(toLocalDate(entry.day)),
              )}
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
              (entry.awaitsFirstSave
                ? words.notSavedYet
                : common.changesSaveAutomatically)}
          </span>
          {entry.workoutId !== null && (
            <InlineConfirm
              action={words.removeWorkout}
              question={words.removeWorkoutQuestion}
              confirm={words.remove}
              onConfirm={() => {
                void remove();
              }}
            />
          )}
          <Button variant="primary" onClick={done}>
            {common.done}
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
            {formats.formatWorkoutSize(draft.blocks.length, setCountOf(draft))}
          </p>
        )}
        {draft.blocks.map((block) => (
          <ExerciseBlockView key={block.key} block={block} entry={entry} />
        ))}
        <ExercisePicker
          label={words.addExercise}
          excludedIds={draft.blocks.map((block) => block.exercise.id)}
          onPick={(exercise) => {
            edit((current) => withExercise(current, exercise));
          }}
        />
        <div className={styles["details"]}>
          <label className={styles["detail"]}>
            <span className={styles["detailLabel"]}>{words.day}</span>
            <DateField
              label={words.dayOfWorkout}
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
            <span className={styles["detailLabel"]}>{words.start}</span>
            <TimeField
              label={words.startTime}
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
            label={words.duration}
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
          label={words.notes}
          value={draft.notes}
          maxLength={GYM_WORKOUT_NOTES_MAX_LENGTH}
          placeholder={words.notesPlaceholder}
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
