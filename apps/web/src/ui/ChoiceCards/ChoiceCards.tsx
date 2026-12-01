import { useId, type ReactElement, type ReactNode, type Ref } from "react";
import styles from "./ChoiceCards.module.css";

export interface ChoiceCardOption {
  id: string;
  label: string;
  preview: ReactNode;
}

export type ChoiceCardsSize = "regular" | "compact";

export interface ChoiceCardsProps {
  label: string;
  options: readonly ChoiceCardOption[];
  value: string;
  size?: ChoiceCardsSize;
  checkedRef?: Ref<HTMLInputElement>;
  onChoose: (id: string) => void;
}

export function ChoiceCards({
  label,
  options,
  value,
  size = "regular",
  checkedRef,
  onChoose,
}: ChoiceCardsProps): ReactElement {
  const groupName = useId();
  return (
    <div
      className={styles["cards"]}
      role="radiogroup"
      aria-label={label}
      data-size={size}
    >
      {options.map((option) => {
        const checked = option.id === value;
        return (
          <label
            key={option.id}
            className={styles["card"]}
            data-selected={checked}
          >
            <input
              ref={checked ? checkedRef : undefined}
              className={styles["input"]}
              type="radio"
              name={groupName}
              value={option.id}
              checked={checked}
              onChange={() => {
                onChoose(option.id);
              }}
            />
            <span className={styles["preview"]} aria-hidden="true">
              {option.preview}
            </span>
            <span className={styles["label"]}>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
