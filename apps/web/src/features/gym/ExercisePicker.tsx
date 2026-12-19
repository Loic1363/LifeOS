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
  useWording,
} from "../../ui";
import styles from "./gym.module.css";
import type { Wording } from "../../style";

export interface ExercisePickerProps {
  label: string;
  excludedIds: readonly number[];
  onPick: (exercise: GymExercise) => void;
}

const NOTHING_PICKED = "";
const NEW_EXERCISE = "new";

function optionGroups(
  exercises: readonly GymExercise[],
  label: string,
  { messages }: Wording,
): readonly SelectOptionGroup[] {
  const words = messages.entry.gym;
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
      : [{ label: words.builtIn, options: optionsOf(builtIn) }]),
    {
      label: words.yourExercises,
      options: [
        ...optionsOf(custom),
        { value: NEW_EXERCISE, label: words.newExerciseOption },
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
  const { common, entry } = useWording().messages;
  const words = entry.gym;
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
        issue === undefined
          ? words.exerciseFailed
          : words.nameRefused(issue.message),
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className={styles["newExercise"]}
      role="group"
      aria-label={words.newExercise}
    >
      <TextField
        label={words.exerciseName}
        value={name}
        maxLength={GYM_EXERCISE_NAME_MAX_LENGTH}
        autoFocus
        {...(error === undefined ? {} : { error })}
        onChange={setName}
      />
      <div className={styles["newExerciseKind"]}>
        <SelectField
          label={words.measure}
          value={measure}
          groups={[
            {
              label: words.measure,
              options: GYM_MEASURES.map((value) => ({
                value,
                label: words.measures[value],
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
          label={words.load}
          value={load}
          groups={[
            {
              label: words.load,
              options: GYM_LOADS.map((value) => ({
                value,
                label: words.loads[value],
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
        <Button onClick={onCancel}>{common.cancel}</Button>
        <Button
          variant="primary"
          disabled={pending || name.trim() === ""}
          onClick={() => {
            void add();
          }}
        >
          {words.addExercise}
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
  const wording = useWording();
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
      groups={optionGroups(available, label, wording)}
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
