import {
  GYM_EXERCISE_NAME_MAX_LENGTH,
  GYM_LOADS,
  GYM_MEASURES,
  type GymExercise,
  type GymLoad,
  type GymMeasure,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { fieldIssuesOf, useGymActions, useGymExercises } from "../../data";
import {
  Button,
  SelectField,
  TextField,
  type SelectOptionGroup,
} from "../../ui";
import styles from "./gym.module.css";
import { LOAD_LABELS, MEASURE_LABELS } from "./gym-labels";

export interface ExercisePickerProps {
  label: string;
  excludedIds: readonly number[];
  onPick: (exercise: GymExercise) => void;
}

export const NEW_EXERCISE_FAILED = "The exercise couldn't be added.";

const NOTHING_PICKED = "";
const NEW_EXERCISE = "new";

function optionGroups(
  exercises: readonly GymExercise[],
  label: string,
): readonly SelectOptionGroup[] {
  const optionsOf = (group: readonly GymExercise[]) =>
    group.map((exercise) => ({
      value: String(exercise.id),
      label: exercise.name,
    }));
  const builtIn = exercises.filter((exercise) => exercise.builtIn !== null);
  const custom = exercises.filter((exercise) => exercise.builtIn === null);
  return [
    { label, options: [{ value: NOTHING_PICKED, label: `${label}…` }] },
    ...(builtIn.length === 0
      ? []
      : [{ label: "Built-in", options: optionsOf(builtIn) }]),
    {
      label: "Your exercises",
      options: [
        ...optionsOf(custom),
        { value: NEW_EXERCISE, label: "New exercise…" },
      ],
    },
  ];
}

function isMeasure(value: string): value is GymMeasure {
  return GYM_MEASURES.some((measure) => measure === value);
}

function isLoad(value: string): value is GymLoad {
  return GYM_LOADS.some((load) => load === value);
}

interface NewExerciseFormProps {
  onAdded: (exercise: GymExercise) => void;
  onCancel: () => void;
}

function NewExerciseForm({
  onAdded,
  onCancel,
}: NewExerciseFormProps): ReactElement {
  const actions = useGymActions();
  const [name, setName] = useState("");
  const [measure, setMeasure] = useState<GymMeasure>("reps");
  const [load, setLoad] = useState<GymLoad>("bodyweight");
  const [error, setError] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);

  const add = async (): Promise<void> => {
    setPending(true);
    setError(undefined);
    try {
      onAdded(await actions.addExercise({ name: name.trim(), measure, load }));
    } catch (failure) {
      const issue = fieldIssuesOf(failure).find(
        (candidate) => candidate.path === "name",
      );
      setError(
        issue === undefined ? NEW_EXERCISE_FAILED : `Name: ${issue.message}`,
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className={styles["newExercise"]}
      role="group"
      aria-label="New exercise"
    >
      <TextField
        label="Exercise name"
        value={name}
        maxLength={GYM_EXERCISE_NAME_MAX_LENGTH}
        autoFocus
        {...(error === undefined ? {} : { error })}
        onChange={setName}
      />
      <div className={styles["newExerciseKind"]}>
        <SelectField
          label="Measure"
          value={measure}
          groups={[
            {
              label: "Measure",
              options: GYM_MEASURES.map((value) => ({
                value,
                label: MEASURE_LABELS[value],
              })),
            },
          ]}
          onChange={(value) => {
            if (isMeasure(value)) {
              setMeasure(value);
            }
          }}
        />
        <SelectField
          label="Load"
          value={load}
          groups={[
            {
              label: "Load",
              options: GYM_LOADS.map((value) => ({
                value,
                label: LOAD_LABELS[value],
              })),
            },
          ]}
          onChange={(value) => {
            if (isLoad(value)) {
              setLoad(value);
            }
          }}
        />
      </div>
      <div className={styles["rowActions"]}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant="primary"
          disabled={pending || name.trim() === ""}
          onClick={() => {
            void add();
          }}
        >
          Add exercise
        </Button>
      </div>
    </div>
  );
}

export function ExercisePicker({
  label,
  excludedIds,
  onPick,
}: ExercisePickerProps): ReactElement {
  const exercises = useGymExercises();
  const [creating, setCreating] = useState(false);
  const available = (exercises.data?.exercises ?? []).filter(
    (exercise) => !excludedIds.includes(exercise.id),
  );

  if (creating) {
    return (
      <NewExerciseForm
        onAdded={(exercise) => {
          setCreating(false);
          onPick(exercise);
        }}
        onCancel={() => {
          setCreating(false);
        }}
      />
    );
  }
  return (
    <SelectField
      label={label}
      value={NOTHING_PICKED}
      groups={optionGroups(available, label)}
      onChange={(value) => {
        if (value === NEW_EXERCISE) {
          setCreating(true);
          return;
        }
        const picked = available.find(
          (exercise) => String(exercise.id) === value,
        );
        if (picked !== undefined) {
          onPick(picked);
        }
      }}
    />
  );
}
