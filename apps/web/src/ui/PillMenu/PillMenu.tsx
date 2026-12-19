import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Icon } from "../Icon/Icon";
import pillStyles from "../PillSelect/PillSelect.module.css";
import styles from "./PillMenu.module.css";
import { useWording } from "../wording/WordingProvider";

export interface PillMenuOption<Value extends string> {
  value: Value;
  label: string;
}

export interface PillMenuProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly PillMenuOption<Value>[];
  icon?: ReactNode;
  onChange: (value: Value) => void;
}

const OPTION = '[role="option"]';

export function PillMenu<Value extends string>({
  label,
  value,
  options,
  icon,
  onChange,
}: PillMenuProps<Value>): ReactElement {
  const { labelled } = useWording().messages.common;
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const menu = container.current;
    const selected =
      menu?.querySelector<HTMLElement>(`${OPTION}[aria-selected="true"]`) ??
      menu?.querySelector<HTMLElement>(OPTION);
    selected?.focus();
    const closeOnOutsidePress = (event: PointerEvent): void => {
      if (event.target instanceof Node && !menu?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, [open]);

  const close = (): void => {
    setOpen(false);
    trigger.current?.focus();
  };

  const choose = (chosen: Value): void => {
    close();
    if (chosen !== value) {
      onChange(chosen);
    }
  };

  const moveFocus = (event: KeyboardEvent<HTMLUListElement>): void => {
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>(OPTION),
    ];
    const index = items.findIndex((item) => item === document.activeElement);
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={container} className={styles["menu"]}>
      <button
        ref={trigger}
        type="button"
        className={pillStyles["pill"]}
        aria-label={labelled(label, current?.label ?? value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => {
          setOpen((shown) => !shown);
        }}
      >
        {icon !== undefined && (
          <span className={pillStyles["lead"]}>{icon}</span>
        )}
        <span className={pillStyles["value"]}>{current?.label ?? value}</span>
        <span className={pillStyles["chevron"]}>
          <Icon glyph={AltArrowDownIcon} size="sm" />
        </span>
      </button>
      {open && (
        <ul
          id={listId}
          className={styles["list"]}
          role="listbox"
          aria-label={label}
          onKeyDown={moveFocus}
        >
          {options.map((option) => (
            <li key={option.value} role="presentation">
              <button
                type="button"
                role="option"
                className={styles["option"]}
                aria-selected={option.value === value}
                onClick={() => {
                  choose(option.value);
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
