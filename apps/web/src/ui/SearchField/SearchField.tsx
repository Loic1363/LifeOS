import { MagnifierIcon } from "@solar-icons/react/linear/magnifier";
import type { ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./SearchField.module.css";

export interface SearchFieldProps {
  value: string;
  label: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

export function SearchField({
  value,
  label,
  placeholder,
  onChange,
}: SearchFieldProps): ReactElement {
  return (
    <label className={styles["field"]}>
      <span className={styles["lead"]}>
        <Icon glyph={MagnifierIcon} />
      </span>
      <input
        type="search"
        className={styles["input"]}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </label>
  );
}
