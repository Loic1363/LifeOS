import type { ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./ColorSwatches.module.css";

export interface ColorSwatchOption<Value extends MarkerArea = MarkerArea> {
  value: Value;
  label: string;
}

export interface ColorSwatchesProps<Value extends MarkerArea = MarkerArea> {
  label: string;
  options: readonly ColorSwatchOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

export function ColorSwatches<Value extends MarkerArea = MarkerArea>({
  label,
  options,
  value,
  onChange,
}: ColorSwatchesProps<Value>): ReactElement {
  return (
    <div className={styles["swatches"]} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className={styles["swatch"]}
          aria-checked={option.value === value}
          aria-label={option.label}
          title={option.label}
          onClick={() => {
            onChange(option.value);
          }}
        >
          <AreaMarker area={option.value} size="md" />
        </button>
      ))}
    </div>
  );
}
