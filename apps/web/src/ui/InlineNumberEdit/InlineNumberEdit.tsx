import {
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
} from "react";
import styles from "./InlineNumberEdit.module.css";
import { useWording } from "../wording/WordingProvider";

export interface InlineNumberEditProps {
  label: string;
  value: string;
  display: string;
  suffix?: string;
  invalid?: boolean;
  accepts?: (text: string) => boolean;
  onCommit: (text: string) => void;
}

const acceptAnything = (): boolean => true;

export function InlineNumberEdit({
  label,
  value,
  display,
  suffix,
  invalid = false,
  accepts = acceptAnything,
  onCommit,
}: InlineNumberEditProps): ReactElement {
  const { labelled } = useWording().messages.common;
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (): void => {
    if (draft !== null) {
      setDraft(null);
      onCommit(draft.trim());
    }
  };

  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
    }
  };

  if (draft === null) {
    return (
      <button
        type="button"
        className={styles["value"]}
        data-invalid={invalid}
        aria-label={labelled(label, display)}
        onClick={() => {
          setDraft(value);
        }}
      >
        {display}
      </button>
    );
  }

  return (
    <span className={styles["editor"]}>
      <input
        className={styles["input"]}
        value={draft}
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        autoFocus
        onFocus={(event) => {
          event.currentTarget.select();
        }}
        onChange={(event) => {
          if (accepts(event.target.value)) {
            setDraft(event.target.value);
          }
        }}
        onKeyDown={handleKey}
        onBlur={commit}
      />
      {suffix !== undefined && (
        <span className={styles["suffix"]}>{suffix}</span>
      )}
    </span>
  );
}
