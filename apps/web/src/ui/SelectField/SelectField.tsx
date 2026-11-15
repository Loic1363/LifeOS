import type { ReactElement } from "react";
import styles from "./SelectField.module.css";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectOptionGroup {
  label: string;
  options: readonly SelectOption[];
}

export interface SelectFieldProps {
  label: string;
  value: string;
  groups: readonly SelectOptionGroup[];
  onChange: (value: string) => void;
}

export function SelectField({
  label,
  value,
  groups,
  onChange,
}: SelectFieldProps): ReactElement {
  return (
    <select
      className={styles["select"]}
      aria-label={label}
      title={label}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    >
      {groups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
