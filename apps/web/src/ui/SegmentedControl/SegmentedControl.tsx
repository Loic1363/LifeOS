import type { ReactElement } from "react";
import styles from "./SegmentedControl.module.css";

export interface SegmentedOption<Value extends string> {
  value: Value;
  label: string;
  language?: string;
}

export type SegmentedSize = "regular" | "large";

export interface SegmentedControlProps<Value extends string> {
  options: readonly SegmentedOption<Value>[];
  value: Value | null;
  label: string;
  stretch?: boolean;
  size?: SegmentedSize;
  onChange: (value: Value) => void;
  onClear?: () => void;
}

export function SegmentedControl<Value extends string>({
  options,
  value,
  label,
  stretch = false,
  size = "regular",
  onChange,
  onClear,
}: SegmentedControlProps<Value>): ReactElement {
  const select = (selected: Value): void => {
    if (selected === value && onClear !== undefined) {
      onClear();
      return;
    }
    onChange(selected);
  };

  return (
    <div
      className={styles["track"]}
      role="radiogroup"
      aria-label={label}
      data-stretch={stretch}
      data-size={size}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className={styles["segment"]}
          aria-checked={option.value === value}
          lang={option.language}
          onClick={() => {
            select(option.value);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
