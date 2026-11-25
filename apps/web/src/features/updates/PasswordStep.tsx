import { useState, type ReactElement } from "react";
import { Button, PasswordField } from "../../ui";
import styles from "./updates.module.css";

export interface PasswordStepProps {
  label: string;
  confirmLabel: string;
  hint?: string;
  busy: boolean;
  error: string | null;
  danger?: boolean;
  autoFocus?: boolean;
  onConfirm: (password: string) => void;
  onCancel?: () => void;
}

export const PASSWORD_HINT =
  "Installing, going back and changing these settings ask for the Files password.";

export function PasswordStep({
  label,
  confirmLabel,
  hint = PASSWORD_HINT,
  busy,
  error,
  danger = false,
  autoFocus = true,
  onConfirm,
  onCancel,
}: PasswordStepProps): ReactElement {
  const [password, setPassword] = useState("");
  const confirm = (): void => {
    if (password !== "" && !busy) {
      onConfirm(password);
    }
  };
  return (
    <div className={styles["passwordStep"]}>
      <PasswordField
        label={label}
        value={password}
        purpose="current"
        {...(error === null ? { hint } : { error })}
        autoFocus={autoFocus}
        disabled={busy}
        onChange={setPassword}
        onEnter={confirm}
      />
      <div className={styles["formRow"]}>
        <Button
          variant={danger ? "danger" : "primary"}
          disabled={password === "" || busy}
          onClick={confirm}
        >
          {busy ? "Working…" : confirmLabel}
        </Button>
        {onCancel !== undefined && (
          <Button disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}
