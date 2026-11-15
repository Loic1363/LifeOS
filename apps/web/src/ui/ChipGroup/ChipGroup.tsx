import type { ReactElement } from "react";
import styles from "./ChipGroup.module.css";

export interface ChipOption<Value extends string> {
  value: Value;
  label: string;
  accessibleLabel?: string;
  count?: number;
}

export interface ChipGroupProps<Value extends string> {
  options: readonly ChipOption<Value>[];
  value: Value;
  label: string;
  onChange: (value: Value) => void;
}

export function ChipGroup<Value extends string>({
  options,
  value,
  label,
  onChange,
}: ChipGroupProps<Value>): ReactElement {
  const [only] = options;
  if (only !== undefined && options.length === 1) {
    return (
      <span className={styles["group"]}>
        <span
          className={styles["chip"]}
          data-static="true"
          aria-label={only.accessibleLabel ?? only.label}
        >
          {only.label}
        </span>
      </span>
    );
  }
  return (
    <div className={styles["group"]} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className={styles["chip"]}
          aria-checked={option.value === value}
          aria-label={option.accessibleLabel}
          onClick={() => {
            onChange(option.value);
          }}
        >
          {option.label}
          {option.count !== undefined && option.count > 0 && (
            <span className={styles["count"]}>{option.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
