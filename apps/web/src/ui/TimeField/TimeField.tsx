import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
} from "react";
import styles from "./TimeField.module.css";
import { isTimeEntry, parseTimeEntry } from "./time-entry";
import { useWording } from "../wording/WordingProvider";

export type TimeFieldLayout = "inline" | "field";

export interface TimeFieldProps {
  label: string;
  value: string | null;
  layout?: TimeFieldLayout;
  placeholder?: string;
  error?: string;
  validate?: (time: string) => string | undefined;
  startsEditing?: boolean;
  onCommit: (time: string) => void;
  onClear?: () => void;
}

export const TIME_FIELD_PLACEHOLDER = "--:--";
const ENTRY_HINT = "HH:MM";
const ENTRY_MAX_LENGTH = 5;

interface TimeEntryOptions {
  readonly value: string | null;
  readonly keepsRefusedEntry: boolean;
  readonly startsEditing?: boolean;
  readonly validate: ((time: string) => string | undefined) | undefined;
  readonly onCommit: (time: string) => void;
  readonly onClear: (() => void) | undefined;
}

interface TimeEntry {
  readonly draft: string | null;
  readonly refusal: string | undefined;
  readonly begin: () => void;
  readonly type: (text: string) => void;
  readonly commit: () => boolean;
  readonly cancel: () => void;
}

function useTimeEntry({
  value,
  keepsRefusedEntry,
  startsEditing = false,
  validate,
  onCommit,
  onClear,
}: TimeEntryOptions): TimeEntry {
  const { format } = useWording().messages.entry.time;
  const [draft, setDraft] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | undefined>(undefined);
  const shownValue = useRef(value);

  useEffect(() => {
    shownValue.current = value;
  }, [value]);

  useEffect(() => {
    if (startsEditing) {
      setDraft((current) => current ?? shownValue.current ?? "");
    }
  }, [startsEditing]);

  const cancel = (): void => {
    setDraft(null);
    setRefusal(undefined);
  };

  const commit = (): boolean => {
    if (draft === null) {
      return true;
    }
    if (draft.trim() === "" || draft === value) {
      cancel();
      if (draft.trim() === "" && value !== null) {
        onClear?.();
      }
      return true;
    }
    const time = parseTimeEntry(draft);
    const refused = time === null ? format : validate?.(time);
    if (time === null || refused !== undefined) {
      setRefusal(refused);
      if (!keepsRefusedEntry) {
        setDraft(null);
      }
      return false;
    }
    cancel();
    onCommit(time);
    return true;
  };

  return {
    draft,
    refusal,
    begin: () => {
      setDraft(value ?? "");
    },
    type: (text) => {
      if (isTimeEntry(text)) {
        setDraft(text);
        setRefusal(undefined);
      }
    },
    commit,
    cancel,
  };
}

function LabelledTimeField({
  label,
  value,
  error,
  validate,
  onCommit,
  onClear,
}: TimeFieldProps): ReactElement {
  const inputId = useId();
  const messageId = useId();
  const entry = useTimeEntry({
    value,
    keepsRefusedEntry: false,
    validate,
    onCommit,
    onClear,
  });
  const message = entry.refusal ?? error;

  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      if (!entry.commit()) {
        event.preventDefault();
        event.stopPropagation();
      }
    } else if (event.key === "Escape" && entry.draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      entry.cancel();
    }
  };

  return (
    <span className={styles["field"]}>
      <label className={styles["caption"]} htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={styles["fieldInput"]}
        value={entry.draft ?? value ?? ""}
        inputMode="numeric"
        autoComplete="off"
        maxLength={ENTRY_MAX_LENGTH}
        placeholder={ENTRY_HINT}
        aria-invalid={message !== undefined}
        aria-describedby={message === undefined ? undefined : messageId}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
        onChange={(event) => {
          entry.type(event.target.value);
        }}
        onKeyDown={handleKey}
        onBlur={entry.commit}
      />
      {message !== undefined && (
        <span id={messageId} className={styles["error"]} role="alert">
          {message}
        </span>
      )}
    </span>
  );
}

function InlineTimeField({
  label,
  value,
  placeholder = TIME_FIELD_PLACEHOLDER,
  validate,
  startsEditing = false,
  onCommit,
  onClear,
}: TimeFieldProps): ReactElement {
  const words = useWording().messages.entry.time;
  const errorId = useId();
  const entry = useTimeEntry({
    value,
    keepsRefusedEntry: true,
    startsEditing,
    validate,
    onCommit,
    onClear,
  });

  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      entry.commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      entry.cancel();
    }
  };

  if (entry.draft === null) {
    return (
      <button
        type="button"
        className={styles["value"]}
        data-empty={value === null}
        aria-label={
          value === null ? words.notSet(label) : words.valueOf(label, value)
        }
        onClick={entry.begin}
      >
        {value ?? placeholder}
      </button>
    );
  }

  return (
    <span className={styles["editor"]}>
      <input
        className={styles["input"]}
        value={entry.draft}
        inputMode="numeric"
        autoComplete="off"
        maxLength={ENTRY_MAX_LENGTH}
        placeholder={ENTRY_HINT}
        aria-label={label}
        aria-invalid={entry.refusal !== undefined}
        aria-describedby={entry.refusal === undefined ? undefined : errorId}
        autoFocus
        onFocus={(event) => {
          event.currentTarget.select();
        }}
        onChange={(event) => {
          entry.type(event.target.value);
        }}
        onKeyDown={handleKey}
        onBlur={entry.commit}
      />
      {entry.refusal !== undefined && (
        <span id={errorId} className={styles["error"]} role="alert">
          {entry.refusal}
        </span>
      )}
    </span>
  );
}

export function TimeField(props: TimeFieldProps): ReactElement {
  return props.layout === "field" ? (
    <LabelledTimeField {...props} />
  ) : (
    <InlineTimeField {...props} />
  );
}
