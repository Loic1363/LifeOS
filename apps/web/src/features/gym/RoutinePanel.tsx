import {
  GYM_ROUTINE_NAME_MAX_LENGTH,
  type GymRoutine,
} from "@lifeos/contracts";
import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowUpIcon } from "@solar-icons/react/linear/alt-arrow-up";
import { useState, type ReactElement } from "react";
import { useGymActions } from "../../data";
import {
  Button,
  Icon,
  IconButton,
  InlineConfirm,
  LinkButton,
  SidePanel,
  TextField,
  figureHost,
} from "../../ui";
import { ExerciseFigure } from "./ExerciseFigure";
import { ExercisePicker } from "./ExercisePicker";
import styles from "./gym.module.css";
import { amountLabelOf, amountUnitOf, isWeighted } from "./gym-labels";
import {
  EMPTY_ROUTINE_DRAFT,
  canPlanMore,
  draftOfRoutine,
  isCountText,
  sentRoutine,
  withPlanned,
  withPlannedEdited,
  withPlannedMoved,
  withoutPlanned,
  type PlannedDraft,
  type RoutineDraft,
} from "./routine-draft";
import { isAmountText, isWeightText } from "./workout-draft";
import { englishWording } from "../../style";

export interface RoutinePanelProps {
  open: boolean;
  routine?: GymRoutine | null;
  onClose: () => void;
}

export const ROUTINE_NOT_SAVED = "The routine couldn't be saved.";
export const ROUTINE_NOT_DELETED = "The routine couldn't be deleted.";

interface PlannedRowProps {
  planned: PlannedDraft;
  first: boolean;
  last: boolean;
  onChange: (change: (draft: RoutineDraft) => RoutineDraft) => void;
}

function PlannedRow({
  planned,
  first,
  last,
  onChange,
}: PlannedRowProps): ReactElement {
  const { exercise, key } = planned;
  return (
    <li
      className={styles["planned"]}
      aria-label={exercise.name}
      {...figureHost}
    >
      <div className={styles["blockHead"]}>
        <ExerciseFigure exercise={exercise} />
        <h3 className={styles["blockName"]}>{exercise.name}</h3>
        <span className={styles["plannedMoves"]}>
          <IconButton
            icon={<Icon glyph={AltArrowUpIcon} />}
            label={`Move ${exercise.name} up`}
            disabled={first}
            onClick={() => {
              onChange((draft) => withPlannedMoved(draft, key, -1));
            }}
          />
          <IconButton
            icon={<Icon glyph={AltArrowDownIcon} />}
            label={`Move ${exercise.name} down`}
            disabled={last}
            onClick={() => {
              onChange((draft) => withPlannedMoved(draft, key, 1));
            }}
          />
        </span>
      </div>
      <div className={styles["plannedFields"]}>
        <TextField
          label={`Sets of ${exercise.name}`}
          labelHidden
          value={planned.sets}
          width="md"
          inputMode="numeric"
          suffix="sets"
          onChange={(sets) => {
            if (isCountText(sets)) {
              onChange((draft) => withPlannedEdited(draft, key, { sets }));
            }
          }}
        />
        <TextField
          label={`${amountLabelOf(exercise, englishWording)} of ${exercise.name}`}
          labelHidden
          value={planned.amount}
          width="md"
          inputMode="numeric"
          suffix={amountUnitOf(exercise, englishWording)}
          onChange={(amount) => {
            if (isAmountText(amount)) {
              onChange((draft) => withPlannedEdited(draft, key, { amount }));
            }
          }}
        />
        {isWeighted(exercise) && (
          <TextField
            label={`Weight of ${exercise.name}`}
            labelHidden
            value={planned.weight}
            width="md"
            inputMode="decimal"
            suffix="kg"
            onChange={(weight) => {
              if (isWeightText(weight)) {
                onChange((draft) => withPlannedEdited(draft, key, { weight }));
              }
            }}
          />
        )}
        <span className={styles["setRemoval"]}>
          <LinkButton
            label={`Remove ${exercise.name} from the routine`}
            onClick={() => {
              onChange((draft) => withoutPlanned(draft, key));
            }}
          >
            Remove
          </LinkButton>
        </span>
      </div>
    </li>
  );
}

function OpenRoutinePanel({
  routine = null,
  onClose,
}: Omit<RoutinePanelProps, "open">): ReactElement {
  const actions = useGymActions();
  const [draft, setDraft] = useState<RoutineDraft>(() =>
    routine === null ? EMPTY_ROUTINE_DRAFT : draftOfRoutine(routine),
  );
  const [tried, setTried] = useState(false);
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const sent = sentRoutine(draft);
  const title = routine === null ? "New routine" : "Edit routine";

  const change = (edit: (current: RoutineDraft) => RoutineDraft): void => {
    setDraft(edit);
  };

  const save = async (): Promise<void> => {
    setTried(true);
    if (!sent.ok) {
      return;
    }
    setPending(true);
    setFailure(undefined);
    try {
      await (routine === null
        ? actions.addRoutine(sent.input)
        : actions.updateRoutine(routine.id, sent.input));
      onClose();
    } catch {
      setFailure(ROUTINE_NOT_SAVED);
      setPending(false);
    }
  };

  const remove = async (id: number): Promise<void> => {
    setFailure(undefined);
    try {
      await actions.removeRoutine(id);
      onClose();
    } catch {
      setFailure(ROUTINE_NOT_DELETED);
    }
  };

  return (
    <SidePanel
      open
      label={title}
      closeLabel="Close the routine panel"
      onClose={onClose}
      header={<h2 className={styles["panelTitle"]}>{title}</h2>}
      footer={
        <>
          <span className={styles["footnote"]} role="status">
            {tried && !sent.ok ? sent.reason : ""}
          </span>
          {routine !== null && (
            <InlineConfirm
              action="Delete routine"
              question="Delete this routine?"
              confirm="Delete"
              onConfirm={() => {
                void remove(routine.id);
              }}
            />
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={pending}
            onClick={() => {
              void save();
            }}
          >
            Save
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
        <TextField
          label="Routine name"
          value={draft.name}
          maxLength={GYM_ROUTINE_NAME_MAX_LENGTH}
          placeholder="Home routine"
          autoFocus={routine === null}
          onChange={(name) => {
            change((current) => ({ ...current, name }));
          }}
        />
        <TextField
          label="Rest between sets"
          value={draft.restSeconds}
          width="md"
          inputMode="numeric"
          suffix="s"
          onChange={(restSeconds) => {
            if (isCountText(restSeconds)) {
              change((current) => ({ ...current, restSeconds }));
            }
          }}
        />
        <ol className={styles["plannedList"]} aria-label="Exercises">
          {draft.exercises.map((planned, index) => (
            <PlannedRow
              key={planned.key}
              planned={planned}
              first={index === 0}
              last={index === draft.exercises.length - 1}
              onChange={change}
            />
          ))}
        </ol>
        {canPlanMore(draft) && (
          <ExercisePicker
            label="Add exercise"
            excludedIds={draft.exercises.map((planned) => planned.exercise.id)}
            onPick={(exercise) => {
              change((current) => withPlanned(current, exercise));
            }}
          />
        )}
      </div>
    </SidePanel>
  );
}

export function RoutinePanel({
  open,
  ...panel
}: RoutinePanelProps): ReactElement | null {
  return open ? <OpenRoutinePanel {...panel} /> : null;
}
