import type { FreshStartReset, FreshStartResponse } from "@lifeos/contracts";
import { RESET_CONFIRMATION } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useFreshStart, useFreshStartActions } from "../../data";
import { Button, DangerZone, OptionList, TextField } from "../../ui";
import { isWeightText } from "../daily-entry/day-draft";
import { errorText } from "../updates/PasswordStep";
import { useWatchOperation } from "../updates/UpdatesProvider";
import { ResetConfirmDialog, UndoResetDialog } from "./FreshStartDialogs";
import {
  CATEGORIES_LABEL,
  CONTINUE_LABEL,
  EVERY_CATEGORY,
  FRESH_START_DESCRIPTION,
  FRESH_START_TITLE,
  LAST_RESET_TITLE,
  RESULT_TITLE,
  UNDO_LABEL,
  WEIGHT_LABEL,
  categoryOptions,
  chosenCategories,
  isResetCategory,
  resetSummary,
  startDateText,
  undoText,
  weightError,
  weightHint,
  weightOf,
  type CategoryChoice,
} from "./fresh-start-view";
import styles from "./settings.module.css";

const LOADING = "Loading…";
const UNAVAILABLE = "The server did not answer. Try again later.";

export interface LastResetProps {
  reset: FreshStartReset;
  justDone: boolean;
  onUndo?: (() => void) | undefined;
}

export function LastReset({
  reset,
  justDone,
  onUndo,
}: LastResetProps): ReactElement {
  return (
    <div
      className={styles["resetResult"]}
      data-state={justDone ? "done" : "earlier"}
      role={justDone ? "status" : undefined}
    >
      <p className={styles["resetResultTitle"]}>
        {justDone ? RESULT_TITLE : LAST_RESET_TITLE}
      </p>
      <p className={styles["resetResultText"]}>
        {startDateText(reset)} {resetSummary(reset)}
      </p>
      <div className={styles["resetUndo"]}>
        <p className={styles["resetResultText"]}>{undoText(reset)}</p>
        {reset.undo.state === "available" && onUndo !== undefined && (
          <Button onClick={onUndo}>{UNDO_LABEL}</Button>
        )}
      </div>
    </div>
  );
}

export interface FreshStartFormProps {
  state: FreshStartResponse;
  choice: CategoryChoice;
  weight: string;
  onChoice: (choice: CategoryChoice) => void;
  onWeight: (weight: string) => void;
  onContinue: () => void;
}

export function FreshStartForm({
  state,
  choice,
  weight,
  onChoice,
  onWeight,
  onContinue,
}: FreshStartFormProps): ReactElement {
  const error = weightError(weight);
  return (
    <div className={styles["resetForm"]}>
      <OptionList
        label={CATEGORIES_LABEL}
        items={categoryOptions(choice)}
        onToggle={(key, checked) => {
          if (isResetCategory(key)) {
            onChoice({ ...choice, [key]: checked });
          }
        }}
      />
      <div className={styles["resetWeight"]}>
        <TextField
          label={WEIGHT_LABEL}
          value={weight}
          width="weight"
          scale="roomy"
          suffix="kg"
          inputMode="decimal"
          {...(error === undefined ? { hint: weightHint(state) } : { error })}
          onChange={(text) => {
            if (isWeightText(text)) {
              onWeight(text);
            }
          }}
        />
      </div>
      {!state.available && state.unavailableReason !== null && (
        <p className={styles["note"]} role="note">
          {state.unavailableReason}
        </p>
      )}
      <div className={styles["resetActions"]}>
        <Button
          variant="danger"
          disabled={!state.available || weightOf(weight) === null}
          onClick={onContinue}
        >
          {CONTINUE_LABEL}
        </Button>
      </div>
    </div>
  );
}

type Step = "form" | "confirm" | "undo";

export function FreshStartSection(): ReactElement {
  const freshStart = useFreshStart();
  const actions = useFreshStartActions();
  const watch = useWatchOperation();
  const [choice, setChoice] = useState<CategoryChoice>(EVERY_CATEGORY);
  const [typedWeight, setTypedWeight] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("form");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justDone, setJustDone] = useState(false);
  const state = freshStart.data;
  const weight =
    typedWeight ??
    (state?.todayWeightKg == null ? "" : String(state.todayWeightKg));
  const weightKg = weightOf(weight);
  const close = (): void => {
    if (!busy) {
      setStep("form");
      setError(null);
    }
  };
  const failed = (failure: unknown): void => {
    setError(errorText(failure));
    setBusy(false);
  };
  return (
    <DangerZone title={FRESH_START_TITLE} description={FRESH_START_DESCRIPTION}>
      {state === undefined ? (
        <p className={styles["note"]}>
          {freshStart.isError ? UNAVAILABLE : LOADING}
        </p>
      ) : (
        <>
          {state.lastReset !== null && (
            <LastReset
              reset={state.lastReset}
              justDone={justDone}
              onUndo={() => {
                setStep("undo");
              }}
            />
          )}
          <FreshStartForm
            state={state}
            choice={choice}
            weight={weight}
            onChoice={setChoice}
            onWeight={setTypedWeight}
            onContinue={() => {
              setStep("confirm");
            }}
          />
          {step === "confirm" && weightKg !== null && (
            <ResetConfirmDialog
              state={state}
              categories={chosenCategories(choice)}
              weightKg={weightKg}
              busy={busy}
              error={error}
              onClose={close}
              onConfirm={(confirmation, password) => {
                if (confirmation !== RESET_CONFIRMATION) {
                  return;
                }
                setBusy(true);
                setError(null);
                actions
                  .reset({
                    categories: chosenCategories(choice),
                    todayWeightKg: weightKg,
                    confirmation: RESET_CONFIRMATION,
                    password,
                  })
                  .then(() => {
                    setBusy(false);
                    setStep("form");
                    setTypedWeight(null);
                    setJustDone(true);
                  }, failed);
              }}
            />
          )}
          {step === "undo" && state.lastReset !== null && (
            <UndoResetDialog
              reset={state.lastReset}
              busy={busy}
              error={error}
              onClose={close}
              onConfirm={(password) => {
                setBusy(true);
                setError(null);
                actions.undo(password).then((operation) => {
                  setBusy(false);
                  setStep("form");
                  setJustDone(false);
                  watch(operation);
                }, failed);
              }}
            />
          )}
        </>
      )}
    </DangerZone>
  );
}
