import { useId, type ReactElement } from "react";
import styles from "./PasswordField.module.css";

export type PasswordPurpose = "current" | "new";

export interface PasswordFieldProps {
  label: string;
  value: string;
  purpose: PasswordPurpose;
  hint?: string;
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  onEnter?: () => void;
}

const AUTO_COMPLETE: Readonly<Record<PasswordPurpose, string>> = {
  current: "current-password",
  new: "new-password",
};

export function PasswordField({
  label,
  value,
  purpose,
  hint,
  error,
  autoFocus = false,
  disabled = false,
  onChange,
  onEnter,
}: PasswordFieldProps): ReactElement {
  const inputId = useId();
  const messageId = useId();
  const message = error ?? hint;
  return (
    <div className={styles["field"]}>
      <label className={styles["label"]} htmlFor={inputId}>
        {label}
      </label>
      <span className={styles["control"]} data-invalid={error !== undefined}>
        <input
          id={inputId}
          className={styles["input"]}
          type="password"
          value={value}
          autoComplete={AUTO_COMPLETE[purpose]}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={error !== undefined}
          aria-describedby={message === undefined ? undefined : messageId}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && onEnter !== undefined) {
              event.preventDefault();
              onEnter();
            }
          }}
        />
      </span>
      {message !== undefined && (
        <p
          id={messageId}
          className={styles["message"]}
          data-tone={error === undefined ? "hint" : "error"}
          role={error === undefined ? undefined : "alert"}
        >
          {message}
        </p>
      )}
    </div>
  );
}
