import { FILES_NAME_MAX_LENGTH } from "@lifeos/contracts";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import styles from "./files.module.css";

export interface InlineNameFieldProps {
  label: string;
  initialName: string;
  error: string | null;
  busy: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

function stemLength(name: string): number {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? dot : name.length;
}

export function InlineNameField({
  label,
  initialName,
  error,
  busy,
  onSubmit,
  onCancel,
}: InlineNameFieldProps): ReactElement {
  const [name, setName] = useState(initialName);
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();

  useEffect(() => {
    field.current?.focus();
    field.current?.setSelectionRange(0, stemLength(initialName));
  }, [initialName]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    event.stopPropagation();
    const trimmed = name.trim();
    if (event.key === "Enter") {
      event.preventDefault();
      if (trimmed !== "" && !busy) {
        onSubmit(trimmed);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <span
      className={styles["inlineName"]}
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      <input
        ref={field}
        type="text"
        className={styles["inlineNameField"]}
        aria-label={label}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : errorId}
        autoComplete="off"
        spellCheck={false}
        maxLength={FILES_NAME_MAX_LENGTH}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={onCancel}
      />
      {error !== null && (
        <span id={errorId} className={styles["inlineNameError"]} role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
