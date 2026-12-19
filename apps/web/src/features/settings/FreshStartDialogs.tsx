import {
  RESET_CONFIRMATION,
  RESET_UNDO_DAYS,
  type FreshStartReset,
  type FreshStartResponse,
  type ResetCategory,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  AlertBanner,
  Button,
  Dialog,
  PasswordField,
  TextField,
  type DialogPresentation,
  useWording,
} from "../../ui";
import { PasswordStep } from "../updates/PasswordStep";
import {
  canConfirmReset,
  chosenTitles,
  estimateSummary,
  undoWarning,
} from "./fresh-start-view";
import styles from "./settings.module.css";

export interface ResetConfirmDialogProps {
  state: FreshStartResponse;
  categories: readonly ResetCategory[];
  weightKg: number;
  presentation?: DialogPresentation;
  busy: boolean;
  error: string | null;
  onConfirm: (confirmation: string, password: string) => void;
  onClose: () => void;
}

export function ResetConfirmDialog({
  state,
  categories,
  weightKg,
  presentation = "modal",
  busy,
  error,
  onConfirm,
  onClose,
}: ResetConfirmDialogProps): ReactElement {
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const wording = useWording();
  const { common, freshStart: words } = wording.messages;
  const titles = chosenTitles(categories, wording);
  const ready = canConfirmReset(confirmation, password) && !busy;
  const confirm = (): void => {
    if (ready) {
      onConfirm(confirmation, password);
    }
  };
  return (
    <Dialog
      title={words.confirmTitle}
      overline={words.title}
      presentation={presentation}
      onClose={onClose}
    >
      {titles.length === 0 ? (
        <p className={styles["dialogText"]}>{words.nothingDeleted}</p>
      ) : (
        <div className={styles["dialogBlock"]}>
          <p className={styles["dialogLead"]}>{words.deletedLead}</p>
          <ul className={styles["dialogList"]} aria-label={words.deletedList}>
            {titles.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={styles["dialogText"]}>
        {estimateSummary(state, weightKg, wording)}
      </p>
      <ul className={styles["dialogFacts"]} aria-label={words.protections}>
        <li>{words.backupFirst}</li>
        <li>{words.undoPossible(RESET_UNDO_DAYS)}</li>
      </ul>
      <div className={styles["dialogForm"]}>
        <TextField
          label={words.typeToConfirm(RESET_CONFIRMATION)}
          value={confirmation}
          width="md"
          autoFocus
          onChange={setConfirmation}
        />
        <PasswordField
          label={words.filesPassword}
          value={password}
          purpose="current"
          {...(error === null ? {} : { error })}
          disabled={busy}
          onChange={setPassword}
          onEnter={confirm}
        />
        <div className={styles["dialogActions"]}>
          <Button variant="danger" disabled={!ready} onClick={confirm}>
            {busy ? words.working : words.confirm}
          </Button>
          <Button disabled={busy} onClick={onClose}>
            {common.cancel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export interface UndoResetDialogProps {
  reset: FreshStartReset;
  presentation?: DialogPresentation;
  busy: boolean;
  error: string | null;
  onConfirm: (password: string) => void;
  onClose: () => void;
}

export function UndoResetDialog({
  reset,
  presentation = "modal",
  busy,
  error,
  onConfirm,
  onClose,
}: UndoResetDialogProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.freshStart;
  return (
    <Dialog
      title={words.undoTitle}
      overline={words.title}
      presentation={presentation}
      onClose={onClose}
    >
      <AlertBanner message={undoWarning(reset, wording)} />
      <PasswordStep
        label={words.filesPassword}
        confirmLabel={words.undoConfirm}
        hint={words.undoHint}
        danger
        busy={busy}
        error={error}
        onConfirm={onConfirm}
        onCancel={onClose}
      />
    </Dialog>
  );
}
