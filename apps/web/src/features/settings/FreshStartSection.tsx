import type { FreshStartReset, FreshStartResponse } from "@lifeos/contracts";
import { RESET_CONFIRMATION } from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useFreshStart, useFreshStartActions } from "../../data";
import {
  Button,
  DangerZone,
  OptionList,
  TextField,
  useWording,
} from "../../ui";
import { isWeightText } from "../daily-entry/day-draft";
import { errorText } from "../updates/PasswordStep";
import { useWatchOperation } from "../updates/UpdatesProvider";
import { ResetConfirmDialog, UndoResetDialog } from "./FreshStartDialogs";
import {
  EVERY_CATEGORY,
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
  const wording = useWording();
  const words = wording.messages.freshStart;
  return (
    <div
      className={styles["resetResult"]}
      data-state={justDone ? "done" : "earlier"}
      role={justDone ? "status" : undefined}
    >
      <p className={styles["resetResultTitle"]}>
        {justDone ? words.done : words.last}
      </p>
      <p className={styles["resetResultText"]}>
        {startDateText(reset, wording)} {resetSummary(reset, wording)}
      </p>
      <div className={styles["resetUndo"]}>
        <p className={styles["resetResultText"]}>{undoText(reset, wording)}</p>
        {reset.undo.state === "available" && onUndo !== undefined && (
          <Button onClick={onUndo}>{words.undo}</Button>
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
  const wording = useWording();
  const words = wording.messages.freshStart;
  const error = weightError(weight, wording);
  return (
    <div className={styles["resetForm"]}>
      <OptionList
        label={words.whatToReset}
        items={categoryOptions(choice, wording)}
        onToggle={(key, checked) => {
          if (isResetCategory(key)) {
            onChoice({ ...choice, [key]: checked });
          }
        }}
      />
      <div className={styles["resetWeight"]}>
        <TextField
          label={words.todayWeight}
          value={weight}
          width="weight"
          scale="roomy"
          suffix="kg"
          inputMode="decimal"
          {...(error === undefined
            ? { hint: weightHint(state, wording) }
            : { error })}
          onChange={(text) => {
            if (isWeightText(text)) {
              onWeight(text);
            }
          }}
        />
      </div>
      {!state.available && state.unavailableReason !== null && (
        <p className={styles["note"]} role="note">
          {words.unavailable(state.unavailableReason)}
        </p>
      )}
      <div className={styles["resetActions"]}>
        <Button
          variant="danger"
          disabled={!state.available || weightOf(weight) === null}
          onClick={onContinue}
        >
          {words.continue}
        </Button>
      </div>
    </div>
  );
}

type Step = "form" | "confirm" | "undo";

export function FreshStartSection(): ReactElement {
  const wording = useWording();
  const { common, freshStart: words } = wording.messages;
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
    (state?.todayWeightKg == null
      ? ""
      : wording.formats.formatFieldNumber(state.todayWeightKg));
  const weightKg = weightOf(weight);
  const close = (): void => {
    if (!busy) {
      setStep("form");
      setError(null);
    }
  };
  const failed = (failure: unknown): void => {
    setError(errorText(failure, wording));
    setBusy(false);
  };
  return (
    <DangerZone title={words.title} description={words.description}>
      {state === undefined ? (
        <p className={styles["note"]}>
          {freshStart.isError ? common.serverSilent : common.loading}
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
