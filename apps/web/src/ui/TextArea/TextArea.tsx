import { useId, type ReactElement } from "react";
import styles from "./TextArea.module.css";

export interface TextAreaProps {
  label: string;
  value: string;
  labelHidden?: boolean;
  placeholder?: string;
  maxLength?: number;
  counter?: string;
  error?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

export function TextArea({
  label,
  value,
  labelHidden = false,
  placeholder,
  maxLength,
  counter,
  error,
  autoFocus = false,
  onChange,
}: TextAreaProps): ReactElement {
  const inputId = useId();
  const messageId = useId();
  return (
    <div className={styles["field"]}>
      {!labelHidden && (
        <label className={styles["label"]} htmlFor={inputId}>
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={styles["input"]}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus={autoFocus}
        aria-label={labelHidden ? label : undefined}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : messageId}
        data-invalid={error !== undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <span className={styles["footer"]}>
        {error !== undefined && (
          <span id={messageId} className={styles["error"]} role="alert">
            {error}
          </span>
        )}
        {counter !== undefined && (
          <span className={styles["counter"]}>{counter}</span>
        )}
      </span>
    </div>
  );
}
