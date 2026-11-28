import type {
  FreshStartReset,
  FreshStartResponse,
  ResetCategory,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import {
  AlertBanner,
  Button,
  Dialog,
  PasswordField,
  TextField,
  type DialogPresentation,
} from "../../ui";
import { PasswordStep } from "../updates/PasswordStep";
import {
  BACKUP_FIRST_TEXT,
  CONFIRMATION_FIELD_LABEL,
  CONFIRM_LABEL,
  CONFIRM_TITLE,
  FRESH_START_TITLE,
  NOTHING_DELETED_TEXT,
  UNDO_CONFIRM_LABEL,
  UNDO_POSSIBLE_TEXT,
  UNDO_TITLE,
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

export const PASSWORD_LABEL = "Files password";
export const WORKING_LABEL = "Backing up and resetting…";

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
  const titles = chosenTitles(categories);
  const ready = canConfirmReset(confirmation, password) && !busy;
  const confirm = (): void => {
    if (ready) {
      onConfirm(confirmation, password);
    }
  };
  return (
    <Dialog
      title={CONFIRM_TITLE}
      overline={FRESH_START_TITLE}
      presentation={presentation}
      onClose={onClose}
    >
      {titles.length === 0 ? (
        <p className={styles["dialogText"]}>{NOTHING_DELETED_TEXT}</p>
      ) : (
        <div className={styles["dialogBlock"]}>
          <p className={styles["dialogLead"]}>These statistics are deleted:</p>
          <ul className={styles["dialogList"]} aria-label="Statistics deleted">
            {titles.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </div>
      )}
      <p className={styles["dialogText"]}>{estimateSummary(state, weightKg)}</p>
      <ul className={styles["dialogFacts"]} aria-label="What protects you">
        <li>{BACKUP_FIRST_TEXT}</li>
        <li>{UNDO_POSSIBLE_TEXT}</li>
      </ul>
      <div className={styles["dialogForm"]}>
        <TextField
          label={CONFIRMATION_FIELD_LABEL}
          value={confirmation}
          width="md"
          autoFocus
          onChange={setConfirmation}
        />
        <PasswordField
          label={PASSWORD_LABEL}
          value={password}
          purpose="current"
          {...(error === null ? {} : { error })}
          disabled={busy}
          onChange={setPassword}
          onEnter={confirm}
        />
        <div className={styles["dialogActions"]}>
          <Button variant="danger" disabled={!ready} onClick={confirm}>
            {busy ? WORKING_LABEL : CONFIRM_LABEL}
          </Button>
          <Button disabled={busy} onClick={onClose}>
            Cancel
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

export const UNDO_HINT =
  "LifeOS restarts during the restore: this page reconnects by itself.";

export function UndoResetDialog({
  reset,
  presentation = "modal",
  busy,
  error,
  onConfirm,
  onClose,
}: UndoResetDialogProps): ReactElement {
  return (
    <Dialog
      title={UNDO_TITLE}
      overline={FRESH_START_TITLE}
      presentation={presentation}
      onClose={onClose}
    >
      <AlertBanner message={undoWarning(reset)} />
      <PasswordStep
        label={PASSWORD_LABEL}
        confirmLabel={UNDO_CONFIRM_LABEL}
        hint={UNDO_HINT}
        danger
        busy={busy}
        error={error}
        onConfirm={onConfirm}
        onCancel={onClose}
      />
    </Dialog>
  );
}
