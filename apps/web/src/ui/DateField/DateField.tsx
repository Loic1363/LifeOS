import type { ReactElement } from "react";
import styles from "./DateField.module.css";

export interface DateFieldProps {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}

export function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: DateFieldProps): ReactElement {
  return (
    <input
      className={styles["field"]}
      type="date"
      aria-label={label}
      title={label}
      value={value}
      min={min}
      max={max}
      onChange={(event) => {
        if (event.target.value !== "") {
          onChange(event.target.value);
        }
      }}
    />
  );
}
