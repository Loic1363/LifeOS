import type { ReactElement } from "react";
import styles from "./ChoicePills.module.css";

export interface PillChoice<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

export interface ChoicePillsProps<Value extends string> {
  label: string;
  choices: readonly PillChoice<Value>[];
  chosen: Value;
  onChoose: (value: Value) => void;
}

export function ChoicePills<Value extends string>({
  label,
  choices,
  chosen,
  onChoose,
}: ChoicePillsProps<Value>): ReactElement {
  return (
    <div className={styles["pills"]} role="group" aria-label={label}>
      {choices.map(({ value, label: name }) => (
        <button
          key={value}
          type="button"
          className={styles["pill"]}
          aria-pressed={value === chosen}
          onClick={() => {
            onChoose(value);
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
