import { useState, type ReactElement } from "react";
import { Button, PasswordField, useWording } from "../../ui";
import styles from "./updates.module.css";
import { ApiError } from "../../data";
import type { Wording } from "../../style";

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

export function PasswordStep({
  label,
  confirmLabel,
  hint,
  busy,
  error,
  danger = false,
  autoFocus = true,
  onConfirm,
  onCancel,
}: PasswordStepProps): ReactElement {
  const { common, updates } = useWording().messages;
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
        {...(error === null
          ? { hint: hint ?? updates.passwordHint }
          : { error })}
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
          {busy ? updates.working : confirmLabel}
        </Button>
        {onCancel !== undefined && (
          <Button disabled={busy} onClick={onCancel}>
            {common.cancel}
          </Button>
        )}
      </div>
    </div>
  );
}

export function errorText(error: unknown, { messages }: Wording): string {
  if (error instanceof ApiError) {
    return messages.common.apiError(error.code, error.message);
  }
  return error instanceof Error
    ? messages.common.apiError("internal_error", error.message)
    : messages.common.somethingWentWrong;
}
