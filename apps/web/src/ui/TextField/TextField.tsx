import { useId, type ReactElement } from "react";
import styles from "./TextField.module.css";

export type TextFieldWidth = "sm" | "md" | "date" | "weight" | "full";

export type TextFieldScale = "regular" | "roomy" | "display";

export interface TextFieldProps {
  label: string;
  value: string;
  type?: "text" | "time" | "date";
  inputMode?: "text" | "decimal" | "numeric";
  width?: TextFieldWidth;
  scale?: TextFieldScale;
  labelHidden?: boolean;
  suffix?: string;
  placeholder?: string;
  maxLength?: number;
  counter?: string;
  hint?: string;
  error?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

export function TextField({
  label,
  value,
  type = "text",
  inputMode = "text",
  width = "full",
  scale = "regular",
  labelHidden = false,
  suffix,
  placeholder,
  maxLength,
  counter,
  hint,
  error,
  autoFocus = false,
  onChange,
}: TextFieldProps): ReactElement {
  const inputId = useId();
  const messageId = useId();
  const message = error ?? hint;
  return (
    <div className={styles["field"]} data-width={width} data-scale={scale}>
      {!labelHidden && (
        <span className={styles["labelRow"]}>
          <label className={styles["label"]} htmlFor={inputId}>
            {label}
          </label>
          {counter !== undefined && (
            <span className={styles["counter"]}>{counter}</span>
          )}
        </span>
      )}
      <span className={styles["control"]} data-invalid={error !== undefined}>
        <input
          id={inputId}
          className={styles["input"]}
          type={type}
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-label={labelHidden ? label : undefined}
          aria-invalid={error !== undefined}
          aria-describedby={message === undefined ? undefined : messageId}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        />
        {suffix !== undefined && (
          <span className={styles["suffix"]}>{suffix}</span>
        )}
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
