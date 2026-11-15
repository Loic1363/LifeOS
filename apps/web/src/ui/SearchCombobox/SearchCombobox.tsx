import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import {
  useId,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Icon } from "../Icon/Icon";
import { LinkButton } from "../LinkButton/LinkButton";
import styles from "./SearchCombobox.module.css";

export interface SearchOption {
  key: string;
  title: string;
  detail?: string;
  note?: string;
  disabled?: boolean;
}

export type SearchState = "idle" | "searching" | "failed" | "found";

export interface SearchComboboxProps {
  label: string;
  placeholder?: string;
  value: string;
  state: SearchState;
  options: readonly SearchOption[];
  emptyMessage: string;
  failureMessage: string;
  footer?: ReactNode;
  onChange: (value: string) => void;
  onSelect: (key: string) => void;
  onRetry: () => void;
}

const NO_ACTIVE_OPTION = -1;

function nextEnabled(
  options: readonly SearchOption[],
  from: number,
  step: 1 | -1,
): number {
  for (let moved = 1; moved <= options.length; moved += 1) {
    const index =
      (from + step * moved + options.length * (moved + 1)) % options.length;
    if (options[index]?.disabled !== true) {
      return index;
    }
  }
  return NO_ACTIVE_OPTION;
}

export function SearchCombobox({
  label,
  placeholder,
  value,
  state,
  options,
  emptyMessage,
  failureMessage,
  footer,
  onChange,
  onSelect,
  onRetry,
}: SearchComboboxProps): ReactElement {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(NO_ACTIVE_OPTION);
  const listId = useId();
  const open = focused && state !== "idle";
  const activeOption = state === "found" ? options[active] : undefined;

  const leave = (event: FocusEvent<HTMLDivElement>): void => {
    if (
      !(event.relatedTarget instanceof Node) ||
      !event.currentTarget.contains(event.relatedTarget)
    ) {
      setFocused(false);
      setActive(NO_ACTIVE_OPTION);
    }
  };

  const move = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Escape") {
      setFocused(false);
      return;
    }
    if (state !== "found" || options.length === 0) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setFocused(true);
      setActive(
        event.key === "ArrowDown"
          ? nextEnabled(options, active, 1)
          : nextEnabled(options, active === NO_ACTIVE_OPTION ? 0 : active, -1),
      );
    }
    if (event.key === "Enter" && activeOption !== undefined) {
      event.preventDefault();
      onSelect(activeOption.key);
    }
  };

  return (
    <div
      className={styles["combobox"]}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={leave}
    >
      <label className={styles["field"]}>
        <span className={styles["lead"]}>
          <Icon glyph={MagnifierIcon} />
        </span>
        <input
          type="text"
          role="combobox"
          className={styles["input"]}
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeOption === undefined
              ? undefined
              : `${listId}-${activeOption.key}`
          }
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(event) => {
            setActive(NO_ACTIVE_OPTION);
            setFocused(true);
            onChange(event.target.value);
          }}
          onKeyDown={move}
        />
      </label>
      {open && (
        <div className={styles["popover"]} data-state={state}>
          {state === "searching" && (
            <p className={styles["message"]} role="status">
              Searching…
            </p>
          )}
          {state === "failed" && (
            <p className={styles["message"]} role="alert">
              {failureMessage}{" "}
              <LinkButton onClick={onRetry}>Try again</LinkButton>
            </p>
          )}
          {state === "found" && options.length === 0 && (
            <p className={styles["message"]} role="status">
              {emptyMessage}
            </p>
          )}
          <ul
            id={listId}
            className={styles["list"]}
            role="listbox"
            aria-label={`${label} results`}
          >
            {state === "found" &&
              options.map((option, index) => (
                <li
                  key={option.key}
                  id={`${listId}-${option.key}`}
                  className={styles["option"]}
                  role="option"
                  aria-selected={index === active}
                  aria-disabled={option.disabled === true}
                  onPointerEnter={() => {
                    setActive(option.disabled === true ? active : index);
                  }}
                  onPointerDown={(event) => {
                    event.preventDefault();
                  }}
                  onClick={() => {
                    if (option.disabled !== true) {
                      onSelect(option.key);
                    }
                  }}
                >
                  <span className={styles["optionTitle"]}>{option.title}</span>
                  {option.detail !== undefined && option.detail !== "" && (
                    <span className={styles["optionDetail"]}>
                      {option.detail}
                    </span>
                  )}
                  {option.note !== undefined && (
                    <span className={styles["optionNote"]}>{option.note}</span>
                  )}
                </li>
              ))}
          </ul>
          {footer !== undefined && (
            <div className={styles["footer"]}>{footer}</div>
          )}
        </div>
      )}
    </div>
  );
}
