import type { ReactElement } from "react";
import { Checkbox } from "../Checkbox/Checkbox";
import styles from "./OptionList.module.css";

export interface OptionItem {
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly checked: boolean;
}

export interface OptionListProps {
  label: string;
  items: readonly OptionItem[];
  disabled?: boolean;
  onToggle: (key: string, checked: boolean) => void;
}

export function OptionList({
  label,
  items,
  disabled = false,
  onToggle,
}: OptionListProps): ReactElement {
  return (
    <ul className={styles["list"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={styles["item"]}>
          <label className={styles["option"]} data-checked={item.checked}>
            <Checkbox
              label={item.title}
              checked={item.checked}
              disabled={disabled}
              onChange={(checked) => {
                onToggle(item.key, checked);
              }}
            />
            <span className={styles["text"]}>
              <span className={styles["title"]}>{item.title}</span>
              <span className={styles["description"]}>{item.description}</span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
