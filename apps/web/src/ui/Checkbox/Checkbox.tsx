import { useEffect, useRef, type ReactElement } from "react";
import styles from "./Checkbox.module.css";

export interface CheckboxModifiers {
  readonly shiftKey: boolean;
}

export interface CheckboxProps {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  describedBy?: string;
  onChange: (checked: boolean, modifiers: CheckboxModifiers) => void;
}

function heldShift(event: Event): boolean {
  return event instanceof MouseEvent && event.shiftKey;
}

export function Checkbox({
  label,
  checked,
  indeterminate = false,
  disabled = false,
  tabIndex,
  describedBy,
  onChange,
}: CheckboxProps): ReactElement {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (input.current !== null) {
      input.current.indeterminate = indeterminate && !checked;
    }
  }, [indeterminate, checked]);

  return (
    <input
      ref={input}
      type="checkbox"
      className={styles["checkbox"]}
      aria-label={label}
      aria-describedby={describedBy}
      checked={checked}
      disabled={disabled}
      tabIndex={tabIndex}
      onChange={(event) => {
        onChange(event.target.checked, {
          shiftKey: heldShift(event.nativeEvent),
        });
      }}
    />
  );
}
