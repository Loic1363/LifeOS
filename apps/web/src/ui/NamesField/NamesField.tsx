import { useId, useState, type KeyboardEvent, type ReactElement } from "react";
import styles from "./NamesField.module.css";
import {
  completedPart,
  completesAName,
  suggestedNames,
  withSuggestedName,
} from "./names-entry";
import { useWording } from "../wording/WordingProvider";

export interface NamesFieldProps {
  label: string;
  value: string;
  known: readonly string[];
  placeholder?: string;
  maxLength?: number;
  hint?: string;
  error?: string;
  onChange: (value: string, completedNames?: string) => void;
}

const NO_ACTIVE_NAME = -1;

export function NamesField({
  label,
  value,
  known,
  placeholder,
  maxLength,
  hint,
  error,
  onChange,
}: NamesFieldProps): ReactElement {
  const { suggestions: suggestionsOf } = useWording().messages.entry.outings;
  const inputId = useId();
  const listId = useId();
  const messageId = useId();
  const [offering, setOffering] = useState(false);
  const [active, setActive] = useState(NO_ACTIVE_NAME);
  const suggestions = offering ? suggestedNames(value, known) : [];
  const open = suggestions.length > 0;
  const activeName = suggestions[active];
  const message = error ?? hint;

  const stopOffering = (): void => {
    setOffering(false);
    setActive(NO_ACTIVE_NAME);
  };

  const accept = (name: string): void => {
    const completed = withSuggestedName(value, name);
    onChange(completed, completed);
    stopOffering();
  };

  const completeEveryName = (): void => {
    onChange(value, value);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const offered = suggestedNames(value, known);
      if (offered.length === 0) {
        return;
      }
      event.preventDefault();
      setOffering(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const from = active === NO_ACTIVE_NAME && step === -1 ? 0 : active;
      setActive((from + step + offered.length) % offered.length);
      return;
    }
    if (event.key === "Enter" || event.key === "Tab") {
      if (open && activeName !== undefined) {
        event.preventDefault();
        accept(activeName);
      } else {
        completeEveryName();
      }
      return;
    }
    if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      stopOffering();
    }
  };

  return (
    <div className={styles["field"]}>
      <label className={styles["label"]} htmlFor={inputId}>
        {label}
      </label>
      <div className={styles["anchor"]}>
        <input
          id={inputId}
          type="text"
          role="combobox"
          className={styles["input"]}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeName === undefined ? undefined : `${listId}-${String(active)}`
          }
          aria-invalid={error !== undefined}
          aria-describedby={message === undefined ? undefined : messageId}
          onFocus={() => {
            setOffering(true);
          }}
          onBlur={() => {
            stopOffering();
            completeEveryName();
          }}
          onChange={(event) => {
            const text = event.target.value;
            setOffering(true);
            setActive(NO_ACTIVE_NAME);
            if (completesAName(value, text)) {
              onChange(text, completedPart(text));
            } else {
              onChange(text);
            }
          }}
          onKeyDown={handleKey}
        />
        <ul
          id={listId}
          className={styles["list"]}
          role="listbox"
          aria-label={suggestionsOf(label)}
          hidden={!open}
        >
          {suggestions.map((name, index) => (
            <li
              key={name}
              id={`${listId}-${String(index)}`}
              className={styles["option"]}
              role="option"
              aria-selected={index === active}
              onPointerEnter={() => {
                setActive(index);
              }}
              onPointerDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                accept(name);
              }}
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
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
